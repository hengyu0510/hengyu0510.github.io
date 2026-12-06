let connection;

async function database() {
  if (!connection) {
    connection = new Promise((resolve, reject) => {
      const request = indexedDB.open('hengyu-writing-desk', 1);
      request.onupgradeneeded = () => request.result.createObjectStore('drafts', { keyPath: 'id' });
      request.onsuccess = () => resolve(request.result);
      request.onerror = () => reject(request.error);
    });
  }
  return connection;
}

async function transaction(mode, action) {
  const db = await database();
  return new Promise((resolve, reject) => {
    const tx = db.transaction('drafts', mode);
    const result = action(tx.objectStore('drafts'));
    tx.oncomplete = () => resolve(result());
    tx.onabort = tx.onerror = () => reject(tx.error);
  });
}

export function allDrafts() {
  return transaction('readonly', store => {
    const request = store.getAll();
    return () => request.result;
  });
}

export function saveDraft(draft) {
  return transaction('readwrite', store => {
    const request = store.get(draft.id);
    let saved;
    request.onsuccess = () => {
      // Another tab may have advanced or discarded this copy while we typed.
      const fork = (request.result?.version ?? 0) !== draft.version;
      saved = { ...draft, id: fork ? crypto.randomUUID() : draft.id, version: fork ? 1 : draft.version + 1 };
      store.put(saved);
    };
    return () => saved;
  });
}

export function forgetDraft(draft) {
  return transaction('readwrite', store => {
    const request = store.get(draft.id);
    request.onsuccess = () => {
      if (request.result?.version === draft.version) store.delete(draft.id);
    };
    return () => undefined;
  });
}
