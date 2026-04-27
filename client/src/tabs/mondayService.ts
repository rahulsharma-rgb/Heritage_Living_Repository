/**
 * mondayService.ts
 * Booking logic using TIME OVERLAP checks.
 * API token read from REACT_APP_MONDAY_API_KEY in client/.env
 */

const API_URL = "https://api.monday.com/v2";
const API_KEY = process.env.REACT_APP_MONDAY_API_KEY || "";

const BOARDS = {
  APPOINTMENT_SCHEDULER: "5028052964",
  USER_SLOT:             "5028057385",
};

const USER_SLOT_COLUMNS = {
  slot_1: "boolean_mm2r2me2",
  slot_2: "boolean_mm2rk4ex",
  slot_3: "boolean_mm2ra4yk",
};

const APPT_COLUMNS = {
  appointment_date:    "date_mm2rw4ee",
  consultation_status: "color_mm2r6wr6",
  call_duration:       "text_mm2rcq83",
  client:              "text_mm2rkpy5",
  appointment_slot:    "text_mm2rbe83",
};

async function mondayQuery(query: string, variables: Record<string, any> = {}) {
  const res = await fetch(API_URL, {
    method: "POST",
    headers: {
      "Content-Type":  "application/json",
      "Authorization": API_KEY,
      "API-Version":   "2024-01",
    },
    body: JSON.stringify({ query, variables }),
  });
  const json = await res.json();
  if (json.errors) {
    console.error("Monday API errors:", json.errors);
    throw new Error(json.errors[0]?.message || "Monday API error");
  }
  return json.data;
}

function parseSlotLabelToMins(label: string): { startMins: number; endMins: number } | null {
  try {
    const [startStr, endStr] = label.split("–").map((s) => s.trim());
    const toMins = (str: string) => {
      const [time, ampm] = str.trim().split(" ");
      let [h, m] = time.split(":").map(Number);
      if (ampm === "PM" && h !== 12) h += 12;
      if (ampm === "AM" && h === 12) h = 0;
      return h * 60 + m;
    };
    return { startMins: toMins(startStr), endMins: toMins(endStr) };
  } catch {
    return null;
  }
}

function overlaps(aStart: number, aEnd: number, bStart: number, bEnd: number): boolean {
  return aStart < bEnd && bStart < aEnd;
}

export async function getAllUsers() {
  const query = `
    query ($boardId: ID!) {
      boards(ids: [$boardId]) {
        items_page(limit: 100) {
          items { id name }
        }
      }
    }
  `;
  const data = await mondayQuery(query, { boardId: BOARDS.USER_SLOT });
  return (data.boards[0]?.items_page?.items || []).map((i: any) => ({
    id:   i.id,
    name: i.name,
  }));
}

export async function getBookedSubSlots(date: string) {
  const query = `
    query ($boardId: ID!) {
      boards(ids: [$boardId]) {
        items_page(limit: 500) {
          items {
            id name
            column_values(ids: [
              "${APPT_COLUMNS.appointment_date}",
              "${APPT_COLUMNS.appointment_slot}"
            ]) { id text value }
          }
        }
      }
    }
  `;
  try {
    const data  = await mondayQuery(query, { boardId: BOARDS.APPOINTMENT_SCHEDULER });
    const items = data.boards[0]?.items_page?.items || [];
    const bookedRanges: any[] = [];

    items.forEach((item: any) => {
      const dateCol = item.column_values.find((c: any) => c.id === APPT_COLUMNS.appointment_date);
      const slotCol = item.column_values.find((c: any) => c.id === APPT_COLUMNS.appointment_slot);

      let itemDate = "";
      try { itemDate = JSON.parse(dateCol?.value || "{}")?.date || ""; }
      catch { itemDate = dateCol?.text || ""; }

      if (itemDate !== date) return;

      const slotLabel = slotCol?.text?.trim();
      const nameParts = item.name?.split("||");
      const userId    = nameParts?.[1]?.split(" –")?.[0]?.trim();

      if (slotLabel && userId) {
        const range = parseSlotLabelToMins(slotLabel);
        if (range) bookedRanges.push({ userId, label: slotLabel, ...range });
      }
    });

    return bookedRanges;
  } catch (e) {
    console.error("getBookedSubSlots error:", e);
    return [];
  }
}

export async function getUsersWithAvailability(date: string, subSlotLabel: string) {
  const requested = parseSlotLabelToMins(subSlotLabel);
  const [users, bookedRanges] = await Promise.all([getAllUsers(), getBookedSubSlots(date)]);

  return users.map((user: any) => {
    const userRanges = bookedRanges.filter((r: any) => r.userId === user.id);
    const hasOverlap = requested
      ? userRanges.some((r: any) => overlaps(requested.startMins, requested.endMins, r.startMins, r.endMins))
      : false;
    return { ...user, available: !hasOverlap };
  });
}

export function getOverlapCountForSubSlot(bookedRanges: any[], subSlotLabel: string) {
  const requested = parseSlotLabelToMins(subSlotLabel);
  if (!requested) return 0;
  const busyUserIds = new Set<string>();
  bookedRanges.forEach((r) => {
    if (overlaps(requested.startMins, requested.endMins, r.startMins, r.endMins)) {
      busyUserIds.add(r.userId);
    }
  });
  return busyUserIds.size;
}

export async function bookAppointment({
  userId, userName, slotWindowId, subSlotLabel, allSubSlots, date, duration, leadItemId,
}: {
  userId: string; userName: string; slotWindowId: string;
  subSlotLabel: string; allSubSlots: string[]; date: string; duration: number;
  leadItemId?: number;
}) {
  // Build column values — include lead connection if leadItemId is provided
  const colValues: Record<string, any> = {
    [APPT_COLUMNS.appointment_date]:    { date },
    [APPT_COLUMNS.call_duration]:       `${duration} minutes`,
    [APPT_COLUMNS.appointment_slot]:    subSlotLabel,
    [APPT_COLUMNS.client]:              userName,
    [APPT_COLUMNS.consultation_status]: { label: "Scheduled" },
  };

  // Link to the Lead item via board_relation column
  if (leadItemId) {
    colValues["board_relation_mm2s6rtk"] = { item_ids: [String(leadItemId)] };
  }

  const columnValues = JSON.stringify(colValues);

  const createQuery = `
    mutation ($boardId: ID!, $itemName: String!, $columnValues: JSON!) {
      create_item(board_id: $boardId item_name: $itemName column_values: $columnValues) { id }
    }
  `;

  const createData = await mondayQuery(createQuery, {
    boardId:      BOARDS.APPOINTMENT_SCHEDULER,
    itemName:     `${userName}||${userId} – ${subSlotLabel} – ${date}`,
    columnValues,
  });

  const appointmentId = createData.create_item?.id;
  if (!appointmentId) throw new Error("Failed to create appointment in monday.com");

  const bookedRanges = await getBookedSubSlots(date);
  const userRanges   = bookedRanges.filter((r: any) => r.userId === userId);

  const windowStart = allSubSlots.length > 0 ? parseSlotLabelToMins(allSubSlots[0])?.startMins : null;
  const windowEnd   = allSubSlots.length > 0 ? parseSlotLabelToMins(allSubSlots[allSubSlots.length - 1])?.endMins : null;

  let fullyBooked = false;
  if (windowStart != null && windowEnd != null) {
    let cursor = windowStart;
    fullyBooked = true;
    while (cursor < windowEnd) {
      const chunkEnd = cursor + 30;
      const covered  = userRanges.some((r: any) => overlaps(cursor, chunkEnd, r.startMins, r.endMins));
      if (!covered) { fullyBooked = false; break; }
      cursor += 30;
    }
  }

  if (fullyBooked) {
    const checkboxColumnId = (USER_SLOT_COLUMNS as any)[slotWindowId];
    const updateQuery = `
      mutation ($boardId: ID!, $itemId: ID!, $columnId: String!, $value: JSON!) {
        change_column_value(board_id: $boardId item_id: $itemId column_id: $columnId value: $value) { id }
      }
    `;
    await mondayQuery(updateQuery, {
      boardId:  BOARDS.USER_SLOT,
      itemId:   userId,
      columnId: checkboxColumnId,
      value:    JSON.stringify({ checked: "true" }),
    });
  }

  return { appointmentId, userFullyBooked: fullyBooked };
}

const mondayService = { getAllUsers, getBookedSubSlots, getUsersWithAvailability, getOverlapCountForSubSlot, bookAppointment };
export default mondayService;
