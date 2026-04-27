import { Router, Request, Response } from 'express';
import MondayService from '../services/monday-service';

const router = Router();

const getToken = () => process.env.MONDAY_API_TOKEN;
const getBoardId = () => process.env.LEAD_BOARD_ID;

// GET /api/lead/item-full/:itemId — fetch item values + board column settings
router.get('/api/lead/item-full/:itemId', async (req: Request, res: Response) => {
    const token = getToken();
    if (!token) return res.status(500).json({ message: 'MONDAY_API_TOKEN not set in .env' });
    try {
        const result = await MondayService.getItemWithBoardColumns(token, req.params.itemId);
        return res.status(200).json(result);
    } catch (err) {
        console.error(err);
        return res.status(500).json({ message: 'Failed to fetch item' });
    }
});

// GET /api/lead/board-columns/:boardId
router.get('/api/lead/board-columns/:boardId', async (req: Request, res: Response) => {
    const token = getToken();
    if (!token) return res.status(500).json({ message: 'MONDAY_API_TOKEN not set in .env' });
    try {
        const result = await MondayService.getBoardColumns(token, req.params.boardId);
        return res.status(200).json(result);
    } catch (err) {
        console.error(err);
        return res.status(500).json({ message: 'Failed to fetch board columns' });
    }
});

// GET /api/lead/item/:itemId
router.get('/api/lead/item/:itemId', async (req: Request, res: Response) => {
    const token = getToken();
    if (!token) return res.status(500).json({ message: 'MONDAY_API_TOKEN not set in .env' });

    try {
        const item = await MondayService.getItemColumnValues(token, req.params.itemId);
        return res.status(200).json(item);
    } catch (err) {
        console.error(err);
        return res.status(500).json({ message: 'Failed to fetch item' });
    }
});

// PATCH /api/lead/item/:itemId/name
router.patch('/api/lead/item/:itemId/name', async (req: Request, res: Response) => {
    const token = getToken();
    const boardId = getBoardId();
    if (!token)   return res.status(500).json({ message: 'MONDAY_API_TOKEN not set in .env' });
    if (!boardId) return res.status(500).json({ message: 'LEAD_BOARD_ID not set in .env' });
    const { name } = req.body;
    try {
        const result = await MondayService.updateItemName(token, boardId, req.params.itemId, name);
        return res.status(200).json(result);
    } catch (err) {
        return res.status(500).json({ message: 'Failed to update item name', error: String(err) });
    }
});

// POST /api/lead/item/:itemId
router.post('/api/lead/item/:itemId', async (req: Request, res: Response) => {
    const token = getToken();
    const boardId = getBoardId();
    if (!token)   return res.status(500).json({ message: 'MONDAY_API_TOKEN not set in .env' });
    if (!boardId) return res.status(500).json({ message: 'LEAD_BOARD_ID not set in .env' });

    const { columnId, value } = req.body;
    try {
        const result = await MondayService.updateColumnValue(token, boardId, req.params.itemId, columnId, value);
        return res.status(200).json(result);
    } catch (err) {
        return res.status(500).json({ message: 'Failed to update column', error: String(err) });
    }
});

export default router;
