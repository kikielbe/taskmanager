// ============================================
// assets/js/pages/tasks.js  — v2
// ============================================
'use strict';

const Tasks = (() => {

  let state = {
    tasks: [], categories: [], pagination: {},
    filters: { status:'', category_id:'', priority:'', search:'', page:1 },
    taskModal: null, detailModal: null,
  };

  // ── Render Page ───────────────────────────
  async function render(params = {}) {
    UI.setContent(`<div class="page-enter" id="tasksPage">
      <div class="d-flex align-items-center justify-content-between mb-4">
        <div>
          <h4 class="fw-800 mb-1">Tasks</h4>
          <p class="text-muted mb-0 fs-13">Kelola semua task Anda</p>
        </div>
        <button class="btn btn-accent" id="btnNewTask">
          <i class="fa-solid fa-plus me-2"></i>Tambah Task
        </button>
      </div>
      <div class="card mb-3">
        <div class="card-body py-3">
          <div class="row g-2 align-items-center">
            <div class="col-md-4">
              <div class="input-group input-group-sm">
                <span class="input-group-text bg-transparent border-end-0"><i class="fa-solid fa-search text-muted"></i></span>
                <input type="text" class="form-control border-start-0 ps-0" id="searchInput" placeholder="Cari task..." style="box-shadow:none">
              </div>
            </div>
            <div class="col-6 col-md-2">
              <select class="form-select form-select-sm" id="filterStatus">
                <option value="">Semua Status</option>
                <option value="draft">Draft</option>
                <option value="in_progress">In Progress</option>
                <option value="review">Review</option>
                <option value="done">Done</option>
                <option value="cancelled">Cancelled</option>
              </select>
            </div>
            <div class="col-6 col-md-2">
              <select class="form-select form-select-sm" id="filterCategory"><option value="">Semua Kategori</option></select>
            </div>
            <div class="col-6 col-md-2">
              <select class="form-select form-select-sm" id="filterPriority">
                <option value="">Semua Prioritas</option>
                <option value="urgent">Urgent</option>
                <option value="high">High</option>
                <option value="medium">Medium</option>
                <option value="low">Low</option>
              </select>
            </div>
            <div class="col-6 col-md-2 text-end">
              <button class="btn btn-sm btn-outline-secondary" id="btnReset">
                <i class="fa-solid fa-rotate-left me-1"></i>Reset
              </button>
            </div>
          </div>
        </div>
      </div>
      <div id="taskListWrap"></div>
      <div id="paginationWrap" class="mt-3"></div>
    </div>
    ${_taskModalHtml()}${_detailModalHtml()}`);

    await loadCategories();
    bindFilters();
    state.taskModal   = new bootstrap.Modal(document.getElementById('taskModal'));
    state.detailModal = new bootstrap.Modal(document.getElementById('taskDetailModal'));
    document.getElementById('btnNewTask')?.addEventListener('click', () => openTaskModal());

    await loadTasks();
    if (params.openModal) openTaskModal();
    if (params.taskId)    openDetail(params.taskId);
  }

  // ── API Calls ─────────────────────────────
  async function loadTasks() {
    const wrap = document.getElementById('taskListWrap');
    if (wrap) wrap.innerHTML = '<div class="page-loader" style="height:150px"><div class="loader-spinner"></div></div>';
    const res = await API.get('tasks','list',{...state.filters, per_page:15});
    if (!res.success) { UI.toast('Gagal memuat tasks','error'); return; }
    state.tasks      = res.data.tasks;
    state.pagination = res.data.pagination;
    renderTaskList();
    renderPagination();
  }

  async function loadCategories() {
    const res = await API.get('settings','categories');
    if (!res.success) return;
    state.categories = res.data;
    const sel = document.getElementById('filterCategory');
    if (sel) sel.innerHTML = '<option value="">Semua Kategori</option>' +
      state.categories.map(c=>`<option value="${c.id}">${UI.escHtml(c.name)}</option>`).join('');
  }

  // ── Render List ───────────────────────────
  function renderTaskList() {
    const wrap = document.getElementById('taskListWrap');
    if (!wrap) return;
    if (!state.tasks.length) {
      wrap.innerHTML = UI.emptyState('fa-clipboard-list','Belum ada task','Mulai tambahkan task baru.',
        `<button class="btn btn-accent btn-sm mt-2" onclick="document.getElementById('btnNewTask').click()">
           <i class="fa-solid fa-plus me-1"></i>Tambah Task</button>`);
      return;
    }
    wrap.innerHTML = `<div class="d-flex flex-column gap-2">${state.tasks.map(_taskCard).join('')}</div>`;
  }

  function _taskCard(t) {
    const c = t.category_color || '#94a3b8';
    return `<div class="task-item ${t.is_overdue?'overdue':''} ${t.status==='done'?'done':''}" onclick="Tasks.openDetail(${t.id})">
      <div class="d-flex align-items-start gap-3">
        <div style="width:3px;min-height:50px;border-radius:2px;background:${c};flex-shrink:0;margin-top:2px"></div>
        <div class="flex-grow-1 min-w-0">
          <div class="d-flex align-items-start justify-content-between gap-2 mb-2">
            <div class="task-title flex-grow-1 ${t.status==='done'?'text-decoration-line-through text-muted':''}">${UI.escHtml(t.title)}</div>
            <div class="d-flex gap-2 flex-shrink-0">${UI.priority(t.priority)}${UI.badge(t.status)}</div>
          </div>
          <div class="task-meta mb-2">
            ${t.category_name?`<span class="task-meta-item"><span class="cat-dot" style="background:${c}"></span>${UI.escHtml(t.category_name)}</span>`:''}
            ${t.pic?`<span class="task-meta-item"><i class="fa-solid fa-user-tie"></i>${UI.escHtml(t.pic)}</span>`:''}
            <span class="task-meta-item"><i class="fa-regular fa-calendar"></i>${UI.formatDate(t.due_date)}</span>
            ${t.subtask_count>0?`<span class="task-meta-item"><i class="fa-solid fa-list-ul"></i>${t.subtask_done}/${t.subtask_count}</span>`:''}
            ${t.open_problems>0?`<span class="task-meta-item text-danger"><i class="fa-solid fa-triangle-exclamation"></i>${t.open_problems}</span>`:''}
            ${UI.daysLabel(t.days_until_due)}
          </div>
          ${t.subtask_count>0?`<div style="max-width:220px">${UI.progressBar(t.progress,t.status==='done')}</div>`:''}
        </div>
        <div class="d-flex gap-1 flex-shrink-0">
          <button class="btn btn-sm btn-outline-secondary" title="Edit"
                  onclick="event.stopPropagation();Tasks.openTaskModal(${t.id})">
            <i class="fa-solid fa-pen fs-12"></i>
          </button>
          <button class="btn btn-sm btn-outline-danger" title="Hapus"
                  onclick="event.stopPropagation();Tasks.deleteTask(${t.id},'${UI.escHtml(t.title).replace(/'/g,"\\'")}')">
            <i class="fa-solid fa-trash fs-12"></i>
          </button>
        </div>
      </div>
    </div>`;
  }

  function renderPagination() {
    const wrap = document.getElementById('paginationWrap');
    const p    = state.pagination;
    if (!wrap || !p || p.total_pages<=1) { if(wrap) wrap.innerHTML=''; return; }
    let btns = '';
    for (let i=1;i<=p.total_pages;i++)
      btns += `<li class="page-item ${i===p.current?'active':''}"><a class="page-link" href="#" onclick="event.preventDefault();Tasks.goPage(${i})">${i}</a></li>`;
    wrap.innerHTML = `<nav><ul class="pagination pagination-sm justify-content-center">
      <li class="page-item ${!p.has_prev?'disabled':''}"><a class="page-link" href="#" onclick="event.preventDefault();Tasks.goPage(${p.current-1})"><i class="fa-solid fa-chevron-left"></i></a></li>
      ${btns}
      <li class="page-item ${!p.has_next?'disabled':''}"><a class="page-link" href="#" onclick="event.preventDefault();Tasks.goPage(${p.current+1})"><i class="fa-solid fa-chevron-right"></i></a></li>
    </ul></nav><p class="text-center text-muted fs-12 mt-1">Total ${p.total} task</p>`;
  }

  function goPage(p) { state.filters.page=p; loadTasks(); }

  // ── Filters ───────────────────────────────
  function bindFilters() {
    let timer;
    document.getElementById('searchInput')?.addEventListener('input', e => {
      clearTimeout(timer);
      timer = setTimeout(()=>{ state.filters.search=e.target.value; state.filters.page=1; loadTasks(); }, 400);
    });
    const filterMap = { filterStatus:'status', filterCategory:'category_id', filterPriority:'priority' };
    Object.entries(filterMap).forEach(([elId, key]) => {
      document.getElementById(elId)?.addEventListener('change', e => {
        state.filters[key]=e.target.value; state.filters.page=1; loadTasks();
      });
    });
    document.getElementById('btnReset')?.addEventListener('click', ()=>{
      state.filters={status:'',category_id:'',priority:'',search:'',page:1};
      ['searchInput','filterStatus','filterCategory','filterPriority'].forEach(id=>{
        const el=document.getElementById(id); if(el) el.value='';
      });
      loadTasks();
    });
  }

  // ── Task Modal ────────────────────────────
  function openTaskModal(taskId=null) {
    const isEdit = !!taskId;
    const modal  = document.getElementById('taskModal');
    if (!modal) return;

    modal.querySelector('.modal-title').textContent = isEdit ? 'Edit Task' : 'Tambah Task Baru';
    document.getElementById('taskForm').reset();
    document.getElementById('taskId').value = '';

    // Clear inline subtasks
    const subList = document.getElementById('inlineSubtaskList');
    if (subList) subList.innerHTML = '';
    _updateSubCounter();

    // Populate categories
    document.getElementById('taskCategory').innerHTML =
      '<option value="">-- Pilih Kategori --</option>' +
      state.categories.map(c=>`<option value="${c.id}">${UI.escHtml(c.name)}</option>`).join('');

    if (isEdit) {
      API.get('tasks','get',{id:taskId}).then(res => {
        if (!res.success) { UI.toast('Gagal memuat task','error'); return; }
        const t = res.data;
        _setVal('taskId',       t.id);
        _setVal('taskTitle',    t.title);
        _setVal('taskDescription', t.description||'');
        _setVal('taskPic',      t.pic||'');
        _setVal('taskCategory', t.category_id||'');
        _setVal('taskPriority', t.priority);
        _setVal('taskStatus',   t.status);
        _setVal('taskStartDate',t.start_date||'');
        _setVal('taskDueDate',  t.due_date);
        _setVal('taskNotes',    t.notes||'');
        // Load existing subtasks inline
        (t.subtasks||[]).forEach(s => addInlineSubRow(s));
      });
    }

    state.taskModal.show();
    setTimeout(()=>document.getElementById('taskTitle')?.focus(), 300);
  }

  function _setVal(id, val) { const el=document.getElementById(id); if(el) el.value=val; }

  // ── Inline Subtask Rows ───────────────────
  let _subRowId = 0;

  function addInlineSubRow(data={}) {
    _subRowId++;
    const sid  = `sr_${_subRowId}`;
    const list = document.getElementById('inlineSubtaskList');
    if (!list) return;

    const div = document.createElement('div');
    div.className  = 'border rounded p-2 mb-1 bg-surface-2';
    div.dataset.sid = sid;
    div.style.cssText = 'background:var(--bg-surface-2);border-color:var(--border)!important';
    div.innerHTML = `
      <div class="d-flex gap-2 align-items-center mb-2">
        <i class="fa-solid fa-grip-vertical text-muted drag-handle fs-12 mt-1" style="cursor:grab"></i>
        <input type="text" class="form-control form-control-sm flex-grow-1 sub-title-input"
               placeholder="Judul subtask *" value="${UI.escHtml(data.title||'')}" required>
        <button type="button" class="btn btn-sm p-1 px-2" style="border:1px solid #ef4444;color:#ef4444;border-radius:6px"
                onclick="Tasks._removeSubRow('${sid}')">
          <i class="fa-solid fa-xmark fs-11"></i>
        </button>
      </div>
      <div class="row g-2">
        <div class="col-md-4">
          <input type="text" class="form-control form-control-sm sub-pic-input"
                 placeholder="PIC" value="${UI.escHtml(data.pic||'')}">
        </div>
        <div class="col-md-4">
          <input type="date" class="form-control form-control-sm sub-due-input"
                 value="${data.due_date||''}">
        </div>
        <div class="col-md-4">
          <select class="form-select form-select-sm sub-status-input">
            <option value="todo"        ${(data.status||'todo')==='todo'?'selected':''}>To Do</option>
            <option value="in_progress" ${data.status==='in_progress'?'selected':''}>In Progress</option>
            <option value="done"        ${data.status==='done'?'selected':''}>Done</option>
          </select>
        </div>
      </div>
      ${data.id?`<input type="hidden" class="sub-id-input" value="${data.id}">`:''}
    `;
    list.appendChild(div);
    _updateSubCounter();
    div.querySelector('.sub-title-input')?.focus();
  }

  function _removeSubRow(sid) {
    document.querySelector(`[data-sid="${sid}"]`)?.remove();
    _updateSubCounter();
  }

  function _updateSubCounter() {
    const n = document.getElementById('inlineSubtaskList')?.children.length || 0;
    const el = document.getElementById('inlineSubCounter');
    if (el) el.textContent = n;
    const empty = document.getElementById('inlineSubEmpty');
    if (empty) empty.style.display = n > 0 ? 'none' : 'block';
  }

  // ── Save Task (with SweetAlert confirm) ───
  document.addEventListener('click', async e => {
    if (!e.target.closest('#btnSaveTask')) return;
    const btn   = document.getElementById('btnSaveTask');
    const id    = document.getElementById('taskId')?.value;
    const title = document.getElementById('taskTitle')?.value.trim();
    const due   = document.getElementById('taskDueDate')?.value;

    if (!title) { UI.toast('Judul task wajib diisi','error'); return; }
    if (!due)   { UI.toast('Due date wajib diisi','error'); return; }

    const subCount = document.getElementById('inlineSubtaskList')?.children.length || 0;

    const ok = await Swal.fire({
      title:  id ? '💾 Update Task?' : '✅ Simpan Task Baru?',
      html:   `<div class="text-start fs-14">
                 <b>${UI.escHtml(title)}</b>
                 ${subCount>0?`<div class="mt-2 text-muted fs-12"><i class="fa-solid fa-list-ul me-1"></i>${subCount} subtask akan disimpan</div>`:''}
               </div>`,
      icon:   'question',
      showCancelButton:  true,
      confirmButtonText: id ? '<i class="fa-solid fa-save me-1"></i>Ya, Update' : '<i class="fa-solid fa-plus me-1"></i>Ya, Simpan',
      cancelButtonText:  'Batal',
      confirmButtonColor:'var(--accent)',
      reverseButtons:    true,
    });
    if (!ok.isConfirmed) return;

    btn.disabled = true;
    btn.innerHTML = '<i class="fa-solid fa-spinner fa-spin me-1"></i>Menyimpan...';

    const payload = {
      id:          id||undefined,
      title,
      description: document.getElementById('taskDescription')?.value||'',
      pic:         document.getElementById('taskPic')?.value||'',
      category_id: document.getElementById('taskCategory')?.value||'',
      priority:    document.getElementById('taskPriority')?.value||'medium',
      status:      document.getElementById('taskStatus')?.value||'draft',
      start_date:  document.getElementById('taskStartDate')?.value||'',
      due_date:    due,
      notes:       document.getElementById('taskNotes')?.value||'',
    };

    const res = await API.post('tasks', id?'update':'create', payload);
    btn.disabled = false;
    btn.innerHTML = '<i class="fa-solid fa-save me-1"></i>Simpan';

    if (!res.success) { UI.toast(res.message||'Gagal menyimpan','error'); return; }

    const taskId = res.data?.id || parseInt(id);
    if (taskId) await _saveInlineSubtasks(taskId);

    state.taskModal.hide();
    await Swal.fire({
      toast: true, position:'top-end', icon:'success',
      title: id ? 'Task berhasil diupdate!' : 'Task berhasil disimpan!',
      showConfirmButton: false, timer: 2500, timerProgressBar: true,
    });
    await loadTasks();
    App.updateBadges();
  });

  async function _saveInlineSubtasks(taskId) {
    const rows = document.querySelectorAll('#inlineSubtaskList [data-sid]');
    const promises = [];
    rows.forEach(row => {
      const title  = row.querySelector('.sub-title-input')?.value.trim();
      if (!title) return;
      const subId  = row.querySelector('.sub-id-input')?.value;
      const payload = {
        task_id:  taskId, title,
        pic:      row.querySelector('.sub-pic-input')?.value||'',
        due_date: row.querySelector('.sub-due-input')?.value||'',
        status:   row.querySelector('.sub-status-input')?.value||'todo',
      };
      if (subId) payload.id = subId;
      promises.push(API.post('subtasks', subId?'update':'create', payload));
    });
    if (promises.length) await Promise.all(promises);
  }

  // ── Delete Task ───────────────────────────
  async function deleteTask(id, title) {
    const ok = await Swal.fire({
      title: '🗑️ Hapus Task?',
      html:  `Task <b>${UI.escHtml(title)}</b> akan dihapus permanen beserta semua subtask & problem-nya.`,
      icon:  'warning',
      showCancelButton:  true,
      confirmButtonText: '<i class="fa-solid fa-trash me-1"></i>Ya, Hapus',
      cancelButtonText:  'Batal',
      confirmButtonColor:'#ef4444',
      reverseButtons:    true,
    });
    if (!ok.isConfirmed) return;
    const res = await API.post('tasks','delete',{id});
    if (res.success) {
      UI.toast(res.message,'success');
      await loadTasks(); App.updateBadges();
    } else { UI.toast(res.message,'error'); }
  }

  // ── Detail Modal ──────────────────────────
  async function openDetail(taskId) {
    const modal = document.getElementById('taskDetailModal');
    if (!modal) return;
    modal.querySelector('.modal-body').innerHTML =
      '<div class="page-loader" style="height:200px"><div class="loader-spinner"></div></div>';
    state.detailModal.show();
    const res = await API.get('tasks','get',{id:taskId});
    if (!res.success) { UI.toast('Gagal memuat detail','error'); return; }
    _renderDetail(res.data);
  }

  function _renderDetail(t) {
    const modal = document.getElementById('taskDetailModal');
    if (!modal) return;
    modal.querySelector('#detailTaskId').value      = t.id;
    modal.querySelector('.modal-title').textContent = t.title;

    const doneCount = (t.subtasks||[]).filter(s=>s.status==='done').length;
    const total     = (t.subtasks||[]).length;
    const progress  = total>0 ? Math.round((doneCount/total)*100) : (t.status==='done'?100:0);

    modal.querySelector('.modal-body').innerHTML = `
      <div class="d-flex flex-wrap gap-2 mb-3">
        ${UI.badge(t.status)} ${UI.priority(t.priority)}
        ${t.category_name?`<span class="task-meta-item"><span class="cat-dot me-1" style="background:${t.category_color}"></span>${UI.escHtml(t.category_name)}</span>`:''}
        ${t.is_overdue?UI.daysLabel(t.days_until_due):''}
      </div>
      <div class="row g-3 mb-3 fs-13">
        ${t.pic?`<div class="col-6"><small class="text-muted d-block"><i class="fa-solid fa-user-tie me-1"></i>PIC</small><span class="fw-600">${UI.escHtml(t.pic)}</span></div>`:''}
        ${t.start_date?`<div class="col-6"><small class="text-muted d-block">Start</small><span class="fw-600">${UI.formatDate(t.start_date)}</span></div>`:''}
        <div class="col-6"><small class="text-muted d-block">Due Date</small>
          <span class="fw-600 ${t.is_overdue?'text-danger':''}">${UI.formatDate(t.due_date)}</span></div>
      </div>
      ${t.description?`<div class="mb-3"><small class="text-muted fw-600 d-block mb-1">Deskripsi</small><p class="fs-13 mb-0">${UI.escHtml(t.description)}</p></div>`:''}
      ${t.notes?`<div class="mb-3"><small class="text-muted fw-600 d-block mb-1">Catatan</small><p class="fs-13 mb-0">${UI.escHtml(t.notes)}</p></div>`:''}
      <div class="mb-3">
        <div class="d-flex justify-content-between mb-1">
          <small class="fw-600 text-muted">Progress</small>
          <small class="fw-700 text-accent">${progress}%</small>
        </div>
        ${UI.progressBar(progress,t.status==='done')}
      </div>
      <div class="mb-3">
        <label class="form-label">Ubah Status Cepat</label>
        <select class="form-select form-select-sm" onchange="Tasks.quickStatus(${t.id},this.value)">
          <option value="draft"       ${t.status==='draft'?'selected':''}>Draft</option>
          <option value="in_progress" ${t.status==='in_progress'?'selected':''}>In Progress</option>
          <option value="review"      ${t.status==='review'?'selected':''}>Review</option>
          <option value="done"        ${t.status==='done'?'selected':''}>Done</option>
          <option value="cancelled"   ${t.status==='cancelled'?'selected':''}>Cancelled</option>
        </select>
      </div>
      <div class="mb-3">
        <div class="d-flex align-items-center justify-content-between mb-2">
          <label class="form-label mb-0 fw-700"><i class="fa-solid fa-list-ul me-1 text-accent"></i>Subtasks (${total})</label>
          <button class="btn btn-sm" style="border:1px solid var(--accent);color:var(--accent);border-radius:6px;font-size:12px;padding:3px 10px"
                  onclick="Tasks.openSubModal(${t.id})">
            <i class="fa-solid fa-plus me-1"></i>Tambah
          </button>
        </div>
        <div id="subtaskListDetail">${_renderSubList(t.subtasks||[],t.id)}</div>
      </div>
      ${(t.problems||[]).filter(p=>p.status!=='resolved').length>0?`
      <div>
        <label class="form-label fw-700 text-danger mb-2">
          <i class="fa-solid fa-triangle-exclamation me-1"></i>Open Problems
        </label>
        ${(t.problems||[]).filter(p=>p.status!=='resolved').map(p=>`
          <div class="problem-card mb-2 ${p.status}" style="padding:10px">
            <div class="fw-600 fs-13">${UI.escHtml(p.title)}</div>
            <div class="fs-12 text-muted mt-1">${UI.escHtml((p.description||'').substring(0,100))}...</div>
          </div>`).join('')}
      </div>`:''}
    `;
    initSubSort(t.id);
  }

  function _renderSubList(subs, taskId) {
    if (!subs.length) return `<div class="text-center text-muted py-2 fs-12"><i class="fa-regular fa-circle-dot me-1"></i>Belum ada subtask</div>`;
    return `<div id="subtaskSortable" data-task-id="${taskId}">
      ${subs.map(s=>`
        <div class="subtask-item mb-1" data-id="${s.id}">
          <i class="fa-solid fa-grip-vertical drag-handle text-muted fs-12"></i>
          <input type="checkbox" class="subtask-check" ${s.status==='done'?'checked':''}
                 onchange="Tasks.toggleSubtask(${s.id},this.checked,${taskId})">
          <div class="flex-grow-1 min-w-0">
            <div class="subtask-title ${s.status==='done'?'done-text':''}">${UI.escHtml(s.title)}</div>
            <div class="d-flex gap-3 mt-1 flex-wrap">
              ${s.pic?`<span class="fs-12 text-muted"><i class="fa-solid fa-user-tie me-1"></i>${UI.escHtml(s.pic)}</span>`:''}
              ${s.due_date?`<span class="fs-12 text-muted"><i class="fa-regular fa-calendar me-1"></i>${UI.formatDate(s.due_date)}</span>`:''}
              ${s.is_overdue?`<span class="overdue-pill">overdue</span>`:''}
            </div>
          </div>
          <div class="d-flex gap-1">
            <button class="btn p-1" onclick="Tasks.openSubModal(${taskId},${s.id})"><i class="fa-solid fa-pen fs-11 text-muted"></i></button>
            <button class="btn p-1" onclick="Tasks.deleteSubtask(${s.id},${taskId})"><i class="fa-solid fa-xmark fs-11 text-danger"></i></button>
          </div>
        </div>`).join('')}
    </div>`;
  }

  async function quickStatus(taskId, status) {
    const res = await API.post('tasks','status',{id:taskId,status});
    if (res.success) { UI.toast('Status diperbarui','success'); await loadTasks(); App.updateBadges(); }
    else UI.toast(res.message,'error');
  }

  async function toggleSubtask(id, checked, taskId) {
    await API.post('subtasks','status',{id,status:checked?'done':'todo'});
    await refreshSubtasks(taskId);
    await loadTasks();
  }

  async function refreshSubtasks(taskId) {
    const res = await API.get('subtasks','list',{task_id:taskId});
    const el  = document.getElementById('subtaskListDetail');
    if (el && res.success) { el.innerHTML = _renderSubList(res.data,taskId); initSubSort(taskId); }
  }

  function initSubSort(taskId) {
    const el = document.getElementById('subtaskSortable');
    if (!el||!window.Sortable) return;
    if (el._sort) el._sort.destroy();
    el._sort = Sortable.create(el,{
      handle:'.drag-handle', animation:150,
      onEnd: async ()=>{
        const items = [...el.querySelectorAll('[data-id]')].map(i=>i.dataset.id);
        await API.post('subtasks','reorder',{items});
      }
    });
  }

  async function deleteSubtask(id, taskId) {
    const ok = await Swal.fire({
      title:'Hapus Subtask?', icon:'warning', showCancelButton:true,
      confirmButtonText:'Ya, Hapus', confirmButtonColor:'#ef4444',
      cancelButtonText:'Batal', reverseButtons:true,
    });
    if (!ok.isConfirmed) return;
    const res = await API.post('subtasks','delete',{id});
    if (res.success) { UI.toast('Subtask dihapus','success'); await refreshSubtasks(taskId); await loadTasks(); }
  }

  async function openSubModal(taskId, subId=null) {
    const isEdit = !!subId;

    // Pre-fetch data sebelum buka modal
    let prefill = { title:'', pic:'', start_date:'', due_date:'', status:'todo' };
    if (isEdit) {
      const res = await API.get('subtasks','list',{task_id:taskId});
      const sub = (res.data||[]).find(s => s.id == subId);
      if (sub) prefill = { title:sub.title, pic:sub.pic||'', start_date:sub.start_date||'', due_date:sub.due_date||'', status:sub.status };
    }

    // Populate form
    document.getElementById('subModalTitle').textContent  = isEdit ? 'Edit Subtask' : 'Tambah Subtask';
    document.getElementById('subModalTaskId').value       = taskId;
    document.getElementById('subModalSubId').value        = subId || '';
    document.getElementById('subModalTitleInput').value   = prefill.title;
    document.getElementById('subModalPic').value          = prefill.pic;
    document.getElementById('subModalStartDate').value    = prefill.start_date;
    document.getElementById('subModalDueDate').value      = prefill.due_date;
    document.getElementById('subModalStatus').value       = prefill.status;
    document.getElementById('subModalError').textContent  = '';

    // Bootstrap nested modal — harus set z-index lebih tinggi
    const subModal = document.getElementById('subModal');
    subModal.style.zIndex = '1060'; // di atas detail modal (1055)

    state.subModal = state.subModal || new bootstrap.Modal(subModal, { backdrop: false });
    state.subModal.show();

    // Focus ke field judul setelah modal terbuka
    subModal.addEventListener('shown.bs.modal', () => {
      document.getElementById('subModalTitleInput')?.focus();
    }, { once: true });
  }

  // Save subtask dari modal
  document.addEventListener('click', async e => {
    if (!e.target.closest('#btnSaveSubModal')) return;

    const taskId  = document.getElementById('subModalTaskId')?.value;
    const subId   = document.getElementById('subModalSubId')?.value;
    const title   = document.getElementById('subModalTitleInput')?.value.trim();
    const errEl   = document.getElementById('subModalError');
    const btn     = document.getElementById('btnSaveSubModal');

    if (!title) { errEl.textContent = 'Judul subtask wajib diisi'; return; }
    errEl.textContent = '';

    btn.disabled = true;
    btn.innerHTML = '<i class="fa-solid fa-spinner fa-spin me-1"></i>Menyimpan...';

    const payload = {
      task_id:    taskId,
      title,
      pic:        document.getElementById('subModalPic')?.value||'',
      start_date: document.getElementById('subModalStartDate')?.value||'',
      due_date:   document.getElementById('subModalDueDate')?.value||'',
      status:     document.getElementById('subModalStatus')?.value||'todo',
    };
    if (subId) payload.id = subId;

    const res = await API.post('subtasks', subId ? 'update' : 'create', payload);

    btn.disabled = false;
    btn.innerHTML = '<i class="fa-solid fa-save me-1"></i>Simpan';

    if (!res.success) { errEl.textContent = res.message || 'Gagal menyimpan'; return; }

    state.subModal?.hide();
    UI.toast(subId ? 'Subtask diperbarui ✅' : 'Subtask ditambahkan ✅', 'success');
    await refreshSubtasks(parseInt(taskId));
    await loadTasks();
  });

  function editFromDetail() {
    const id = document.getElementById('detailTaskId')?.value;
    if (id) { state.detailModal.hide(); openTaskModal(parseInt(id)); }
  }

  function openProblemFromDetail() {
    const id = document.getElementById('detailTaskId')?.value;
    if (id) { state.detailModal.hide(); App.navigate('problems',{openModal:true,taskId:parseInt(id)}); }
  }

  // ── HTML Templates ────────────────────────
  function _taskModalHtml() {
    return `<div class="modal fade" id="taskModal" tabindex="-1">
      <div class="modal-dialog modal-xl">
        <div class="modal-content">
          <div class="modal-header">
            <h5 class="modal-title fw-700">Tambah Task Baru</h5>
            <button type="button" class="btn-close" data-bs-dismiss="modal"></button>
          </div>
          <div class="modal-body">
            <form id="taskForm" onsubmit="return false">
              <input type="hidden" id="taskId">
              <div class="row g-3">
                <!-- Kiri: Info Task -->
                <div class="col-lg-6">
                  <div class="row g-3">
                    <div class="col-12">
                      <label class="form-label">Judul Task *</label>
                      <input type="text" id="taskTitle" class="form-control" placeholder="Masukkan judul task...">
                    </div>
                    <div class="col-12">
                      <label class="form-label">Deskripsi</label>
                      <textarea id="taskDescription" class="form-control" rows="2" placeholder="Opsional"></textarea>
                    </div>
                    <div class="col-md-6">
                      <label class="form-label"><i class="fa-solid fa-user-tie me-1 text-muted"></i>PIC</label>
                      <input type="text" id="taskPic" class="form-control" placeholder="Penanggung jawab">
                    </div>
                    <div class="col-md-6">
                      <label class="form-label">Kategori</label>
                      <select id="taskCategory" class="form-select"><option value="">-- Pilih --</option></select>
                    </div>
                    <div class="col-md-4">
                      <label class="form-label">Prioritas</label>
                      <select id="taskPriority" class="form-select">
                        <option value="low">Low</option>
                        <option value="medium" selected>Medium</option>
                        <option value="high">High</option>
                        <option value="urgent">Urgent</option>
                      </select>
                    </div>
                    <div class="col-md-4">
                      <label class="form-label">Status</label>
                      <select id="taskStatus" class="form-select">
                        <option value="draft" selected>Draft</option>
                        <option value="in_progress">In Progress</option>
                        <option value="review">Review</option>
                        <option value="done">Done</option>
                        <option value="cancelled">Cancelled</option>
                      </select>
                    </div>
                    <div class="col-md-4">
                      <label class="form-label">Start Date</label>
                      <input type="date" id="taskStartDate" class="form-control">
                    </div>
                    <div class="col-md-6">
                      <label class="form-label">Due Date *</label>
                      <input type="date" id="taskDueDate" class="form-control">
                    </div>
                    <div class="col-12">
                      <label class="form-label">Catatan</label>
                      <textarea id="taskNotes" class="form-control" rows="2" placeholder="Opsional"></textarea>
                    </div>
                  </div>
                </div>
                <!-- Kanan: Subtasks -->
                <div class="col-lg-6">
                  <div class="d-flex align-items-center justify-content-between mb-2">
                    <label class="form-label mb-0 fw-700">
                      <i class="fa-solid fa-list-ul me-1 text-accent"></i>Subtasks
                      <span class="badge ms-1 rounded-pill" style="background:var(--accent);font-size:10px" id="inlineSubCounter">0</span>
                    </label>
                    <button type="button" class="btn btn-sm"
                            style="border:1px solid var(--accent);color:var(--accent);border-radius:6px;font-size:12px;padding:4px 12px"
                            onclick="Tasks._removeSubRow&&Tasks.addInlineSubRow()">
                      <i class="fa-solid fa-plus me-1"></i>+ Subtask
                    </button>
                  </div>
                  <div id="inlineSubtaskList" style="max-height:380px;overflow-y:auto;padding-right:4px"></div>
                  <div id="inlineSubEmpty" class="text-center text-muted py-4 fs-12">
                    <i class="fa-regular fa-circle-dot d-block mb-1" style="font-size:20px;opacity:.3"></i>
                    Klik <b>+ Subtask</b> untuk menambahkan subtask
                  </div>
                </div>
              </div>
            </form>
          </div>
          <div class="modal-footer">
            <button class="btn btn-secondary" data-bs-dismiss="modal">Batal</button>
            <button class="btn btn-accent" id="btnSaveTask"><i class="fa-solid fa-save me-1"></i>Simpan</button>
          </div>
        </div>
      </div>
    </div>`;
  }

  function _detailModalHtml() {
    return `<div class="modal fade" id="taskDetailModal" tabindex="-1">
      <div class="modal-dialog modal-lg">
        <div class="modal-content">
          <div class="modal-header">
            <h5 class="modal-title fw-700">Detail Task</h5>
            <button type="button" class="btn-close" data-bs-dismiss="modal"></button>
          </div>
          <input type="hidden" id="detailTaskId">
          <div class="modal-body"></div>
          <div class="modal-footer">
            <button class="btn btn-sm btn-outline-warning" onclick="Tasks.openProblemFromDetail()">
              <i class="fa-solid fa-triangle-exclamation me-1"></i>Laporkan Problem
            </button>
            <button class="btn btn-sm btn-outline-primary" onclick="Tasks.editFromDetail()">
              <i class="fa-solid fa-pen me-1"></i>Edit
            </button>
            <button class="btn btn-sm btn-secondary" data-bs-dismiss="modal">Tutup</button>
          </div>
        </div>
      </div>
    </div>

    <!-- ── Subtask Modal (nested, z-index di atas detail modal) ── -->
    <div class="modal fade" id="subModal" tabindex="-1" style="z-index:1060">
      <div class="modal-dialog modal-dialog-centered" style="max-width:480px">
        <div class="modal-content">
          <div class="modal-header py-3">
            <h6 class="modal-title fw-700" id="subModalTitle">Tambah Subtask</h6>
            <button type="button" class="btn-close" data-bs-dismiss="modal"></button>
          </div>
          <div class="modal-body">
            <input type="hidden" id="subModalTaskId">
            <input type="hidden" id="subModalSubId">

            <div class="mb-3">
              <label class="form-label">Judul *</label>
              <input type="text" id="subModalTitleInput" class="form-control"
                     placeholder="Judul subtask..." autocomplete="off">
            </div>
            <div class="mb-3">
              <label class="form-label"><i class="fa-solid fa-user-tie me-1 text-muted"></i>PIC</label>
              <input type="text" id="subModalPic" class="form-control"
                     placeholder="Person in Charge" autocomplete="off">
            </div>
            <div class="row g-3 mb-3">
              <div class="col-6">
                <label class="form-label">Start Date</label>
                <input type="date" id="subModalStartDate" class="form-control">
              </div>
              <div class="col-6">
                <label class="form-label">Due Date</label>
                <input type="date" id="subModalDueDate" class="form-control">
              </div>
            </div>
            <div class="mb-2">
              <label class="form-label">Status</label>
              <select id="subModalStatus" class="form-select">
                <option value="todo">To Do</option>
                <option value="in_progress">In Progress</option>
                <option value="done">Done</option>
              </select>
            </div>
            <div class="text-danger fs-12 mt-2" id="subModalError"></div>
          </div>
          <div class="modal-footer py-2">
            <button class="btn btn-secondary btn-sm" data-bs-dismiss="modal">Batal</button>
            <button class="btn btn-accent btn-sm" id="btnSaveSubModal">
              <i class="fa-solid fa-save me-1"></i>Simpan
            </button>
          </div>
        </div>
      </div>
    </div>`;
  }

  return {
    render, openTaskModal, deleteTask, openDetail, quickStatus,
    toggleSubtask, openSubModal, deleteSubtask, refreshSubtasks,
    editFromDetail, openProblemFromDetail, goPage,
    addInlineSubRow, _removeSubRow,
  };
})();
