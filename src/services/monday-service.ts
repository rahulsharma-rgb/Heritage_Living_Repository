import {ApiClient} from '@mondaydotcomorg/api';
import {GetColumnValueQuery, GetColumnValueQueryVariables} from "../generated/graphql";
import {getColumnValueQuery} from "../queries.graphql";

class MondayService {

    static async getMe(shortLiveToken) {
        try {
            const mondayClient = new ApiClient({token: shortLiveToken});
            const me = await mondayClient.operations.getMeOp();
            return me;
        } catch (err) {
            console.log(err);
        }
    }

    static async getColumnValue(token, itemId, columnId) {
        try {
            const mondayClient = new ApiClient({token: token});

            const params: GetColumnValueQueryVariables = { itemId: [itemId], columnId: [columnId] };
            const response: GetColumnValueQuery = await mondayClient.request<GetColumnValueQuery>(getColumnValueQuery, params);
            return response?.items?.[0]?.column_values?.[0]?.value;
        } catch (err) {
            console.log(err);
        }
    }

    static async changeColumnValue(token, boardId, itemId, columnId, value) {
        try {
            const mondayClient = new ApiClient({token: token});
            const changeStatusColumn = await mondayClient.operations.changeColumnValueOp({
                boardId: boardId,
                itemId: itemId,
                columnId: columnId,
                value: value,
            });
            return changeStatusColumn;
        } catch (err) {
            console.log(err);
        }
    }

    static async getBoardColumns(token, boardId) {
        try {
            const mondayClient = new ApiClient({token});
            const query = `query ($boardId: [ID!]) {
                boards(ids: $boardId) {
                    columns {
                        id
                        title
                        type
                        settings_str
                    }
                }
            }`;
            const response: any = await mondayClient.request(query, { boardId: [String(boardId)] });
            return response?.boards?.[0]?.columns || [];
        } catch (err) {
            console.log(err);
        }
    }

    static async getItemWithBoardColumns(token, itemId) {
        try {
            const mondayClient = new ApiClient({token});
            const query = `query ($itemId: [ID!]) {
                items(ids: $itemId) {
                    id
                    name
                    board {
                        id
                        columns {
                            id
                            title
                            type
                            settings_str
                        }
                    }
                    column_values {
                        id
                        value
                        text
                        type
                    }
                }
            }`;
            const response: any = await mondayClient.request(query, { itemId: [String(itemId)] });
            return response?.items?.[0];
        } catch (err) {
            throw err;
        }
    }

    static async getItemColumnValues(token, itemId) {
        try {
            const mondayClient = new ApiClient({token});
            const query = `query ($itemId: [ID!]) {
                items(ids: $itemId) {
                    id
                    name
                    board { id }
                    column_values {
                        id
                        value
                        text
                        type
                    }
                }
            }`;
            const response: any = await mondayClient.request(query, { itemId: [String(itemId)] });
            return response?.items?.[0];
        } catch (err) {
            console.log(err);
        }
    }

    static async updateItemName(token, boardId, itemId, name) {
        try {
            const mondayClient = new ApiClient({token});
            const mutation = `mutation ($boardId: ID!, $itemId: ID!, $name: String!) {
                change_item_name(board_id: $boardId, item_id: $itemId, name: $name) {
                    id
                }
            }`;
            return await mondayClient.request(mutation, {
                boardId: String(boardId),
                itemId: String(itemId),
                name,
            });
        } catch (err) {
            throw err;
        }
    }

    static async updateColumnValue(token, boardId, itemId, columnId, value) {
        try {
            const mondayClient = new ApiClient({token});
            if (typeof value === 'string' && !value.startsWith('{')) {
                const mutation = `mutation ($boardId: ID!, $itemId: ID!, $columnId: String!, $value: String!) {
                    change_simple_column_value(board_id: $boardId, item_id: $itemId, column_id: $columnId, value: $value) {
                        id
                    }
                }`;
                return await mondayClient.request(mutation, {
                    boardId: String(boardId),
                    itemId: String(itemId),
                    columnId,
                    value: String(value),
                });
            }
            const mutation = `mutation ($boardId: ID!, $itemId: ID!, $columnId: String!, $value: JSON!) {
                change_column_value(board_id: $boardId, item_id: $itemId, column_id: $columnId, value: $value) {
                    id
                }
            }`;
            const jsonValue = typeof value === 'string' ? value : JSON.stringify(value);
            return await mondayClient.request(mutation, {
                boardId: String(boardId),
                itemId: String(itemId),
                columnId,
                value: jsonValue,
            });
        } catch (err) {
            throw err;
        }
    }
}

export default MondayService;
