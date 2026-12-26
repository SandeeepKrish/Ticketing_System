import api from './api';

// Isolated SOP API client (mirrors the standalone /api/sop microservice boundary).
const sopService = {
  listCategories: async () => {
    const { data } = await api.get('/sop/categories');
    return data.categories || [];
  },

  createCategory: async (payload) => {
    const { data } = await api.post('/sop/categories', payload);
    return data.category;
  },

  updateCategory: async (id, payload) => {
    const { data } = await api.put(`/sop/categories/${id}`, payload);
    return data.category;
  },

  deleteCategory: async (id) => {
    const { data } = await api.delete(`/sop/categories/${id}`);
    return data;
  },

  listDocuments: async (categoryId) => {
    const { data } = await api.get(`/sop/categories/${categoryId}/documents`);
    return { category: data.category, documents: data.documents || [] };
  },

  uploadDocument: async (categoryId, formData) => {
    const { data } = await api.post(`/sop/categories/${categoryId}/documents`, formData);
    return data.document;
  },

  getDocument: async (docId) => {
    const { data } = await api.get(`/sop/documents/${docId}`);
    return data.document;
  },

  deleteDocument: async (docId) => {
    const { data } = await api.delete(`/sop/documents/${docId}`);
    return data;
  },

  fetchDocumentBlob: async (docId, mode = 'view') => {
    const { data } = await api.get(`/sop/documents/${docId}/file`, {
      params: { mode },
      responseType: 'blob',
    });
    return data;
  },

  openInNewTab: async (doc) => {
    const ext = doc?.originalName ? doc.originalName.slice(doc.originalName.lastIndexOf('.')).toLowerCase() : '';
    const mimeMap = {
      '.pdf': 'application/pdf',
      '.png': 'image/png',
      '.jpg': 'image/jpeg',
      '.jpeg': 'image/jpeg',
      '.webp': 'image/webp',
      '.txt': 'text/plain; charset=utf-8',
    };
    // Open tab synchronously during click so popup blockers never block it.
    const tab = window.open('', '_blank');
    if (tab) {
      tab.document.title = doc?.title || 'Loading SOP...';
      tab.document.body.innerHTML = '<p style="font-family:sans-serif;padding:24px;color:#475569">Loading document...</p>';
    }
    try {
      const raw = await sopService.fetchDocumentBlob(doc._id, 'view');
      const typed = new Blob([raw], { type: mimeMap[ext] || raw.type || 'application/octet-stream' });
      const url = URL.createObjectURL(typed);
      if (tab && !tab.closed) {
        tab.opener = null;
        tab.location.href = url;
      } else {
        window.open(url, '_blank', 'noopener,noreferrer');
      }
      // Keep the blob URL alive long enough for the new tab to finish reading/printing it.
      setTimeout(() => URL.revokeObjectURL(url), 5 * 60 * 1000);
    } catch (e) {
      if (tab && !tab.closed) tab.close();
      throw e;
    }
  },
};

export default sopService;
