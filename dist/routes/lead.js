"use strict";
var __awaiter = (this && this.__awaiter) || function (thisArg, _arguments, P, generator) {
    function adopt(value) { return value instanceof P ? value : new P(function (resolve) { resolve(value); }); }
    return new (P || (P = Promise))(function (resolve, reject) {
        function fulfilled(value) { try { step(generator.next(value)); } catch (e) { reject(e); } }
        function rejected(value) { try { step(generator["throw"](value)); } catch (e) { reject(e); } }
        function step(result) { result.done ? resolve(result.value) : adopt(result.value).then(fulfilled, rejected); }
        step((generator = generator.apply(thisArg, _arguments || [])).next());
    });
};
var __importDefault = (this && this.__importDefault) || function (mod) {
    return (mod && mod.__esModule) ? mod : { "default": mod };
};
Object.defineProperty(exports, "__esModule", { value: true });
const express_1 = require("express");
const monday_service_1 = __importDefault(require("../services/monday-service"));
const router = (0, express_1.Router)();
const getToken = () => process.env.MONDAY_API_TOKEN;
const getBoardId = () => process.env.LEAD_BOARD_ID;
// GET /api/lead/item/:itemId
router.get('/api/lead/item/:itemId', (req, res) => __awaiter(void 0, void 0, void 0, function* () {
    const token = getToken();
    if (!token)
        return res.status(500).json({ message: 'MONDAY_API_TOKEN not set in .env' });
    try {
        const item = yield monday_service_1.default.getItemColumnValues(token, req.params.itemId);
        return res.status(200).json(item);
    }
    catch (err) {
        console.error(err);
        return res.status(500).json({ message: 'Failed to fetch item' });
    }
}));
// POST /api/lead/item/:itemId
router.post('/api/lead/item/:itemId', (req, res) => __awaiter(void 0, void 0, void 0, function* () {
    const token = getToken();
    const boardId = getBoardId();
    if (!token)
        return res.status(500).json({ message: 'MONDAY_API_TOKEN not set in .env' });
    if (!boardId)
        return res.status(500).json({ message: 'LEAD_BOARD_ID not set in .env' });
    const { columnId, value } = req.body;
    try {
        const result = yield monday_service_1.default.updateColumnValue(token, boardId, req.params.itemId, columnId, value);
        return res.status(200).json(result);
    }
    catch (err) {
        console.error(err);
        return res.status(500).json({ message: 'Failed to update column' });
    }
}));
exports.default = router;
