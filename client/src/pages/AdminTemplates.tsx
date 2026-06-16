import { useEffect, useState } from 'react';
import { api } from '../api';
import { ReplyTemplate } from '../types';

const templateTypes = ['通用', '司机态度', '到站不准时', '车厢卫生', '站点设施损坏', '其他建议'];

export default function AdminTemplates() {
  const [templates, setTemplates] = useState<ReplyTemplate[]>([]);
  const [loading, setLoading] = useState(true);
  const [modalOpen, setModalOpen] = useState(false);
  const [editingTemplate, setEditingTemplate] = useState<ReplyTemplate | null>(null);
  const [formTitle, setFormTitle] = useState('');
  const [formContent, setFormContent] = useState('');
  const [formType, setFormType] = useState('');
  const [formSortOrder, setFormSortOrder] = useState(0);
  const [submitting, setSubmitting] = useState(false);

  const loadTemplates = async () => {
    setLoading(true);
    try {
      const data = await api.getAdminTemplates() as ReplyTemplate[];
      setTemplates(data);
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => { loadTemplates(); }, []);

  const openCreateModal = () => {
    setEditingTemplate(null);
    setFormTitle('');
    setFormContent('');
    setFormType('');
    setFormSortOrder(0);
    setModalOpen(true);
  };

  const openEditModal = (tpl: ReplyTemplate) => {
    setEditingTemplate(tpl);
    setFormTitle(tpl.title);
    setFormContent(tpl.content);
    setFormType(tpl.type || '');
    setFormSortOrder(tpl.sort_order);
    setModalOpen(true);
  };

  const handleSubmit = async () => {
    if (!formTitle.trim() || !formContent.trim()) {
      alert('模板标题和内容不能为空');
      return;
    }
    setSubmitting(true);
    try {
      if (editingTemplate) {
        await api.updateAdminTemplate(editingTemplate.id, {
          title: formTitle,
          content: formContent,
          type: formType || undefined,
          sort_order: formSortOrder,
        });
      } else {
        await api.createAdminTemplate({
          title: formTitle,
          content: formContent,
          type: formType || undefined,
          sort_order: formSortOrder,
        });
      }
      setModalOpen(false);
      loadTemplates();
    } catch (err: unknown) {
      alert(err instanceof Error ? err.message : '操作失败');
    } finally {
      setSubmitting(false);
    }
  };

  const handleDelete = async (tpl: ReplyTemplate) => {
    if (!confirm(`确定要删除模板「${tpl.title}」吗？`)) return;
    try {
      await api.deleteAdminTemplate(tpl.id);
      loadTemplates();
    } catch (err: unknown) {
      alert(err instanceof Error ? err.message : '删除失败');
    }
  };

  return (
    <div className="container">
      <div className="card">
        <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: 20 }}>
          <h2>回复模板管理</h2>
          <button className="btn btn-primary" onClick={openCreateModal}>+ 新增模板</button>
        </div>

        {loading ? (
          <p style={{ color: '#999' }}>加载中...</p>
        ) : templates.length === 0 ? (
          <div className="empty-state">
            <div className="icon">&#128203;</div>
            <p>暂无模板</p>
          </div>
        ) : (
          <div className="table-wrap">
            <table>
              <thead>
                <tr>
                  <th style={{ width: 60 }}>序号</th>
                  <th>模板标题</th>
                  <th style={{ width: 120 }}>分类</th>
                  <th style={{ width: 80 }}>排序</th>
                  <th style={{ width: 150 }}>更新时间</th>
                  <th style={{ width: 140 }}>操作</th>
                </tr>
              </thead>
              <tbody>
                {templates.map((tpl, idx) => (
                  <tr key={tpl.id}>
                    <td style={{ textAlign: 'center', color: '#999' }}>{idx + 1}</td>
                    <td>
                      <div style={{ fontWeight: 500, marginBottom: 4 }}>{tpl.title}</div>
                      <div style={{ fontSize: 12, color: '#999', lineHeight: 1.6 }}>{tpl.content}</div>
                    </td>
                    <td>
                      {tpl.type ? (
                        <span className="type-tag">{tpl.type}</span>
                      ) : (
                        <span style={{ color: '#ccc' }}>-</span>
                      )}
                    </td>
                    <td style={{ textAlign: 'center' }}>{tpl.sort_order}</td>
                    <td style={{ fontSize: 12, color: '#999' }}>{tpl.updated_at}</td>
                    <td>
                      <button className="btn btn-sm" style={{ marginRight: 8 }} onClick={() => openEditModal(tpl)}>编辑</button>
                      <button className="btn btn-sm" style={{ background: '#fff1f0', color: '#ff4d4f' }} onClick={() => handleDelete(tpl)}>删除</button>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )}
      </div>

      {modalOpen && (
        <div className="modal-overlay" onClick={() => setModalOpen(false)}>
          <div className="modal" onClick={e => e.stopPropagation()}>
            <h3>{editingTemplate ? '编辑模板' : '新增模板'}</h3>
            <div className="form-group">
              <label>模板标题 *</label>
              <input
                type="text"
                value={formTitle}
                onChange={e => setFormTitle(e.target.value)}
                placeholder="请输入模板标题"
                maxLength={50}
              />
            </div>
            <div className="form-group">
              <label>分类</label>
              <select value={formType} onChange={e => setFormType(e.target.value)}>
                <option value="">不分类</option>
                {templateTypes.map(t => <option key={t} value={t}>{t}</option>)}
              </select>
            </div>
            <div className="form-group">
              <label>排序</label>
              <input
                type="number"
                value={formSortOrder}
                onChange={e => setFormSortOrder(Number(e.target.value))}
                placeholder="数字越小越靠前"
              />
            </div>
            <div className="form-group">
              <label>模板内容 *</label>
              <textarea
                value={formContent}
                onChange={e => setFormContent(e.target.value)}
                placeholder="请输入模板内容..."
                rows={6}
              />
            </div>
            <div className="modal-actions">
              <button className="btn" style={{ background: '#f0f0f0' }} onClick={() => setModalOpen(false)}>取消</button>
              <button className="btn btn-primary" onClick={handleSubmit} disabled={submitting}>
                {submitting ? '提交中...' : '提交'}
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
