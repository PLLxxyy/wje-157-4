import { Router, Request, Response } from 'express';
import db from '../db';
import { authMiddleware, roleGuard } from '../auth';
import { ReplyTemplate } from '../types';

const router = Router();

// 回复模板列表（管理员）
router.get('/templates', authMiddleware, roleGuard('admin'), (_req: Request, res: Response) => {
  const rows = db.prepare('SELECT * FROM reply_templates ORDER BY sort_order ASC, id ASC').all();
  res.json(rows);
});

// 创建回复模板（管理员）
router.post('/templates', authMiddleware, roleGuard('admin'), (req: Request, res: Response) => {
  const { title, content, type, sort_order } = req.body;

  if (!title || !content) {
    res.status(400).json({ error: '模板标题和内容不能为空' });
    return;
  }

  const result = db.prepare(`
    INSERT INTO reply_templates (title, content, type, sort_order)
    VALUES (?, ?, ?, ?)
  `).run(title, content, type || null, sort_order || 0);

  const template = db.prepare('SELECT * FROM reply_templates WHERE id = ?').get(result.lastInsertRowid);
  res.status(201).json(template);
});

// 更新回复模板（管理员）
router.put('/templates/:id', authMiddleware, roleGuard('admin'), (req: Request, res: Response) => {
  const { title, content, type, sort_order } = req.body;
  const templateId = req.params.id;

  const existing = db.prepare('SELECT * FROM reply_templates WHERE id = ?').get(templateId) as ReplyTemplate | undefined;
  if (!existing) {
    res.status(404).json({ error: '模板不存在' });
    return;
  }

  db.prepare(`
    UPDATE reply_templates
    SET title = ?, content = ?, type = ?, sort_order = ?, updated_at = datetime('now','localtime')
    WHERE id = ?
  `).run(
    title !== undefined ? title : existing.title,
    content !== undefined ? content : existing.content,
    type !== undefined ? type : existing.type,
    sort_order !== undefined ? sort_order : existing.sort_order,
    templateId
  );

  const updated = db.prepare('SELECT * FROM reply_templates WHERE id = ?').get(templateId);
  res.json(updated);
});

// 删除回复模板（管理员）
router.delete('/templates/:id', authMiddleware, roleGuard('admin'), (req: Request, res: Response) => {
  const templateId = req.params.id;

  const existing = db.prepare('SELECT * FROM reply_templates WHERE id = ?').get(templateId);
  if (!existing) {
    res.status(404).json({ error: '模板不存在' });
    return;
  }

  db.prepare('DELETE FROM reply_templates WHERE id = ?').run(templateId);
  res.json({ message: '删除成功' });
});

// 按类型分布
router.get('/stats/by-type', authMiddleware, roleGuard('admin'), (_req: Request, res: Response) => {
  const rows = db.prepare(`
    SELECT type, COUNT(*) as count FROM complaints GROUP BY type ORDER BY count DESC
  `).all();
  res.json(rows);
});

// 按线路排行
router.get('/stats/by-route', authMiddleware, roleGuard('admin'), (_req: Request, res: Response) => {
  const rows = db.prepare(`
    SELECT route, COUNT(*) as count FROM complaints GROUP BY route ORDER BY count DESC
  `).all();
  res.json(rows);
});

// 按月趋势
router.get('/stats/monthly', authMiddleware, roleGuard('admin'), (_req: Request, res: Response) => {
  const rows = db.prepare(`
    SELECT strftime('%Y-%m', created_at) as month, COUNT(*) as count
    FROM complaints
    GROUP BY month
    ORDER BY month
  `).all();
  res.json(rows);
});

// 满意度统计
router.get('/stats/satisfaction', authMiddleware, roleGuard('admin'), (_req: Request, res: Response) => {
  const avgRow = db.prepare(`
    SELECT AVG(rating) as avg_rating, COUNT(rating) as rated_count,
           COUNT(*) as total_count FROM complaints
  `).get();
  const distribution = db.prepare(`
    SELECT rating, COUNT(*) as count FROM complaints WHERE rating IS NOT NULL GROUP BY rating ORDER BY rating
  `).all();
  res.json({ summary: avgRow, distribution });
});

// 总览数据
router.get('/stats/overview', authMiddleware, roleGuard('admin'), (_req: Request, res: Response) => {
  const total = (db.prepare('SELECT COUNT(*) as cnt FROM complaints').get() as { cnt: number }).cnt;
  const pending = (db.prepare("SELECT COUNT(*) as cnt FROM complaints WHERE status = '待受理'").get() as { cnt: number }).cnt;
  const processing = (db.prepare("SELECT COUNT(*) as cnt FROM complaints WHERE status = '处理中'").get() as { cnt: number }).cnt;
  const resolved = (db.prepare("SELECT COUNT(*) as cnt FROM complaints WHERE status = '已回复'").get() as { cnt: number }).cnt;
  res.json({ total, pending, processing, resolved });
});

export default router;
