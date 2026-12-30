// Browser-local drafts for the standalone editor and preview.
window.PortfolioDraft = {
  open() {
    return new Promise((resolve,reject)=>{
      const request=indexedDB.open('portfolio-editor',1);
      request.onupgradeneeded=()=>request.result.createObjectStore('drafts');
      request.onsuccess=()=>resolve(request.result);
      request.onerror=()=>reject(request.error);
    });
  },
  async read() {
    const db=await this.open();
    return new Promise((resolve,reject)=>{
      const tx=db.transaction('drafts','readonly');
      const request=tx.objectStore('drafts').get('current');
      request.onsuccess=()=>resolve(request.result);
      request.onerror=()=>reject(request.error);
      tx.oncomplete=()=>db.close();
    });
  },
  async write(value) {
    const db=await this.open();
    return new Promise((resolve,reject)=>{
      const tx=db.transaction('drafts','readwrite');
      tx.objectStore('drafts').put(value,'current');
      tx.oncomplete=()=>{db.close();resolve()};
      tx.onerror=()=>{db.close();reject(tx.error)};
    });
  },
  async readFileHandle() {
    const db=await this.open();
    return new Promise((resolve,reject)=>{
      const tx=db.transaction('drafts','readonly');
      const request=tx.objectStore('drafts').get('content-file');
      request.onsuccess=()=>resolve(request.result||null);
      request.onerror=()=>reject(request.error);
      tx.oncomplete=()=>db.close();
    });
  },
  async writeFileHandle(handle) {
    const db=await this.open();
    return new Promise((resolve,reject)=>{
      const tx=db.transaction('drafts','readwrite');
      tx.objectStore('drafts').put(handle,'content-file');
      tx.oncomplete=()=>{db.close();resolve()};
      tx.onerror=()=>{db.close();reject(tx.error)};
    });
  }
};
