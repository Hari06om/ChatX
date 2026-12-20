import { asyncHandler } from '../utils/asyncHandler.js';
import { ok } from '../utils/response.js';
import { isImage } from '../middleware/upload.js';
import { removeUploaded } from '../utils/files.js';
import { createMessage, getMessages, markConversationRead, markMessageRead } from '../services/messageService.js';

export const list = asyncHandler(async (req, res) => {
  const data = await getMessages(req.params.conversationId, req.user._id, req.query);
  ok(res, data);
});

export const send = asyncHandler(async (req, res) => {
  const attachment = req.file && {
    url: `/uploads/${req.file.filename}`,
    name: req.file.originalname.slice(0, 200),
    size: req.file.size,
    mimeType: req.file.mimetype,
    isImage: isImage(req.file.mimetype),
  };
  try {
    const message = await createMessage({
      senderId: req.user._id,
      conversationId: req.body.conversationId,
      content: req.body.content,
      attachment,
    });
    ok(res, { message }, 201);
  } catch (err) {
    if (attachment) removeUploaded(attachment.url);
    throw err;
  }
});

export const markRead = asyncHandler(async (req, res) => ok(res, await markMessageRead(req.params.id, req.user._id)));
export const markAllRead = asyncHandler(async (req, res) =>
  ok(res, await markConversationRead(req.params.conversationId, req.user._id))
);
