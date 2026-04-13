'use strict';

const Problems = (() => {
  let state = { tasks:[], probModal:null };

  async function render(params={}) {
    UI.setContent(`<div class="page-enter" id="problemsPage">
      <div class="d-flex align-items-center justify-content-between mb-4">
        <div>
          <h4 class="fw-800 mb-1">Problems & Tindak Lanjut</h4>
          <p class="text-muted mb-0 fs-13">Lacak masalah dan solusi pada setiap task</p>
        </div>
        <button class="btn btn-accent" id="btnNewProb">
          <i class="fa-solid fa-plus me-2"></i>Laporkan Problem
        </button>
      </div>
      <div class="card mb-3">
        <div class="card-body py-3">
          <div class="row g-2">
            <div class="col-md-4">
              <select class="form-select form-select-sm" id="probFilterStatus">
                <option value="">Semua Status</option>
                <option value="open">Open</option>
                <option value="in_progress">In Progress</option>
                <option value="resolved">Resolved</option>
                <option value="ignored">Ignored</option>
              </select>
            </div>
            <div class="col-md-4">
              <select class="form-select form-select-sm" id="probFilterImpact">
                <option value="">Semua Impact</option>
                <option value="critical">Critical</option>
                <option value="high">High</option>
                <option value="medium">Medium</option>
                <option value="low">Low</option>
              </select>
            </div>
          </div>
        </div>
      </div>
      <div id="problemList">
        <div class="page-loader" style="height:200px"><div class="loader-spinner"></div></div>
      </div>
    </div>
    ${_probModalHtml()}`);

    state.probModal = new bootstrap.Modal(document.getElementById('probModal'));
    await _loadTasks();
    await loadProblems();

    ['probFilterStatus','probFilterImpact'].forEach(id =>
      document.getElementById(id)?.addEventListener('change', loadProblems));

    document.getElementById('btnNewProb')?.addEventListener('click', () => openProbModal(null, params.taskId));
    if (params.openModal) openProbModal(null, params.taskId);
  }

  async function _loadTasks() {
    const res = await API.get('tasks','list',{per_page:200});
    if (res.success) state.tasks = res.data.tasks;
  }

  async function loadProblems() {
    const status = document.getElementById('probFilterStatus')?.value||'';
    const impact = document.getElementById('probFilterImpact')?.value||'';
    const res    = await API.get('problems','list',{status,impact});
    const el     = document.getElementById('problemList');
    if (!el) return;

    if (!res.success||!res.data.length) {
      el.innerHTML = UI.emptyState('fa-check-circle','Tidak ada problem','Semua task berjalan lancar! 🎉');
      return;
    }

    const impactColor = {critical:'#b91c1c',high:'#c2410c',medium:'#b45309',low:'#15803d'};
    el.innerHTML = `<div class="d-flex flex-column gap-2">
      ${res.data.map(p=>`
        <div class="problem-card ${p.status}">
          <div class="d-flex align-items-start justify-content-between gap-3">
            <div class="flex-grow-1">
              <div class="d-flex align-items-center gap-2 mb-1 flex-wrap">
                <span class="fw-700 fs-14">${UI.escHtml(p.title)}</span>
                <span class="badge" style="background:${(impactColor[p.impact]||'#64748b')}22;color:${impactColor[p.impact]||'#64748b'};font-size:10px;font-weight:700;padding:3px 8px">
                  ${(p.impact||'').toUpperCase()}
                </span>
                ${_statusBadge(p.status)}
              </div>
              <div class="text-muted fs-12 mb-2">
                <i class="fa-solid fa-link me-1"></i>Task: <strong>${UI.escHtml(p.task_title)}</strong>
                &nbsp;·&nbsp;${UI.formatDate(p.created_at)}
              </div>
              <p class="fs-13 mb-2">${UI.escHtml(p.description)}</p>
              ${p.action_plan?`
                <div class="p-2 rounded mb-2" style="background:var(--bg-surface-2);border:1px solid var(--border)">
                  <div class="fw-600 fs-12 text-muted mb-1"><i class="fa-solid fa-lightbulb me-1 text-warning"></i>Tindak Lanjut:</div>
                  <div class="fs-13">${UI.escHtml(p.action_plan)}</div>
                  ${p.action_deadline?`<div class="fs-12 text-muted mt-1"><i class="fa-regular fa-calendar me-1"></i>Target: ${UI.formatDate(p.action_deadline)}</div>`:''}
                </div>`:''}
              ${p.resolve_note&&p.status==='resolved'?`
                <div class="p-2 rounded" style="background:rgba(16,185,129,.08);border:1px solid rgba(16,185,129,.25)">
                  <div class="fw-600 fs-12 mb-1" style="color:#10b981"><i class="fa-solid fa-check-circle me-1"></i>Catatan Penyelesaian:</div>
                  <div class="fs-13">${UI.escHtml(p.resolve_note)}</div>
                </div>`:''}
            </div>
            <div class="d-flex flex-column gap-1 flex-shrink-0">
              ${p.status!=='resolved'?`
                <button class="btn btn-sm btn-outline-success" onclick="Problems.resolve(${p.id})" title="Resolve">
                  <i class="fa-solid fa-check fs-11"></i>
                </button>`:''}
              <button class="btn btn-sm btn-outline-secondary" onclick="Problems.openProbModal(${p.id})" title="Edit">
                <i class="fa-solid fa-pen fs-11"></i>
              </button>
              <button class="btn btn-sm btn-outline-danger" onclick="Problems.deleteProblem(${p.id})" title="Hapus">
                <i class="fa-solid fa-trash fs-11"></i>
              </button>
            </div>
          </div>
        </div>`).join('')}
    </div>`;
  }

  function _statusBadge(status) {
    const map = {open:'danger',in_progress:'warning',resolved:'success',ignored:'secondary'};
    const lbl = {open:'Open',in_progress:'In Progress',resolved:'Resolved',ignored:'Ignored'};
    return `<span class="badge bg-${map[status]||'secondary'}" style="font-size:10px">${lbl[status]||status}</span>`;
  }

  // Resolve dengan field catatan solusi
  async function resolve(id) {
    const result = await Swal.fire({
      title: '✅ Tandai Resolved',
      html: `<div class="text-start">
        <p class="fs-13 text-muted mb-2">Problem ini akan ditandai sebagai terselesaikan.</p>
        <label class="form-label fw-600 fs-13">Catatan Solusi <span class="text-muted fw-400">(opsional)</span></label>
        <textarea id="sw_resolveNote" class="form-control form-control-sm" rows="3"
                  placeholder="Ceritakan bagaimana masalah ini diselesaikan..."></textarea>
      </div>`,
      icon: 'question',
      showCancelButton:  true,
      confirmButtonText: '<i class="fa-solid fa-check me-1"></i>Ya, Resolved',
      cancelButtonText:  'Batal',
      confirmButtonColor:'#10b981',
      reverseButtons:    true,
    });
    if (!result.isConfirmed) return;

    const note = document.getElementById('sw_resolveNote')?.value||'';
    const res  = await API.post('problems','resolve',{id, resolve_note:note});
    if (res.success) {
      UI.toast('Problem resolved! ✅','success');
      await loadProblems();
      App.updateBadges();
    } else { UI.toast(res.message,'error'); }
  }

  function openProbModal(probId=null, taskId=null) {
    const isEdit = !!probId;
    const form   = document.getElementById('probForm');
    if (!form) return;

    form.reset();
    document.getElementById('probId').value = '';

    // Populate tasks
    document.getElementById('probTaskId').innerHTML =
      '<option value="">-- Pilih Task --</option>' +
      state.tasks.map(t=>`<option value="${t.id}" ${t.id==taskId?'selected':''}>${UI.escHtml(t.title)}</option>`).join('');

    if (isEdit) {
      API.get('problems','list',{}).then(res=>{
        const p = (res.data||[]).find(x=>x.id==probId);
        if (!p) return;
        document.getElementById('probId').value             = p.id;
        document.getElementById('probTaskId').value         = p.task_id;
        document.getElementById('probTitle').value          = p.title;
        document.getElementById('probDesc').value           = p.description;
        document.getElementById('probImpact').value         = p.impact;
        document.getElementById('probActionPlan').value     = p.action_plan||'';
        document.getElementById('probActionDeadline').value = p.action_deadline||'';
        document.getElementById('probStatus').value         = p.status;
        document.getElementById('probResolveNote').value    = p.resolve_note||'';
      });
    }

    document.getElementById('probModalTitle').textContent = isEdit?'Edit Problem':'Laporkan Problem Baru';
    state.probModal.show();
  }

  // Save Problem with SweetAlert confirm
  document.addEventListener('click', async e=>{
    if (!e.target.closest('#btnSaveProb')) return;
    const btn    = document.getElementById('btnSaveProb');
    const id     = document.getElementById('probId').value;
    const title  = document.getElementById('probTitle').value.trim();
    const desc   = document.getElementById('probDesc').value.trim();
    const taskId = document.getElementById('probTaskId').value;

    if (!taskId) { UI.toast('Pilih task terkait','error'); return; }
    if (!title)  { UI.toast('Judul problem wajib diisi','error'); return; }
    if (!desc)   { UI.toast('Deskripsi wajib diisi','error'); return; }

    const ok = await Swal.fire({
      title:  id ? '💾 Update Problem?' : '⚠️ Simpan Problem?',
      html:   `<span class="fw-600">${UI.escHtml(title)}</span>`,
      icon:   'question',
      showCancelButton:  true,
      confirmButtonText: id?'<i class="fa-solid fa-save me-1"></i>Update':'<i class="fa-solid fa-save me-1"></i>Simpan',
      cancelButtonText:  'Batal',
      confirmButtonColor:'var(--accent)',
      reverseButtons:    true,
    });
    if (!ok.isConfirmed) return;

    btn.disabled = true; btn.innerHTML = '<i class="fa-solid fa-spinner fa-spin me-1"></i>Menyimpan...';

    const payload = {
      id:               id||undefined,
      task_id:          taskId, title, description: desc,
      impact:           document.getElementById('probImpact').value,
      action_plan:      document.getElementById('probActionPlan').value,
      action_deadline:  document.getElementById('probActionDeadline').value,
      status:           document.getElementById('probStatus').value,
      resolve_note:     document.getElementById('probResolveNote').value,
    };

    const res = await API.post('problems',id?'update':'create',payload);
    btn.disabled = false; btn.innerHTML = '<i class="fa-solid fa-save me-1"></i>Simpan';

    if (res.success) {
      state.probModal.hide();
      UI.toast(res.message,'success');
      await loadProblems(); App.updateBadges();
    } else { UI.toast(res.message,'error'); }
  });

  async function deleteProblem(id) {
    const ok = await Swal.fire({
      title:'🗑️ Hapus Problem?', icon:'warning',
      showCancelButton:true,
      confirmButtonText:'Ya, Hapus', confirmButtonColor:'#ef4444',
      cancelButtonText:'Batal', reverseButtons:true,
    });
    if (!ok.isConfirmed) return;
    const res = await API.post('problems','delete',{id});
    if (res.success) { UI.toast('Problem dihapus','success'); await loadProblems(); App.updateBadges(); }
    else UI.toast(res.message,'error');
  }

  function _probModalHtml() {
    return `<div class="modal fade" id="probModal" tabindex="-1">
      <div class="modal-dialog modal-lg">
        <div class="modal-content">
          <div class="modal-header">
            <h5 class="modal-title fw-700" id="probModalTitle">Laporkan Problem</h5>
            <button type="button" class="btn-close" data-bs-dismiss="modal"></button>
          </div>
          <div class="modal-body">
            <form id="probForm" onsubmit="return false">
              <input type="hidden" id="probId">
              <div class="row g-3">
                <div class="col-12">
                  <label class="form-label">Task Terkait *</label>
                  <select id="probTaskId" class="form-select"><option value="">-- Pilih Task --</option></select>
                </div>
                <div class="col-12">
                  <label class="form-label">Judul Problem *</label>
                  <input type="text" id="probTitle" class="form-control" placeholder="Ringkasan masalah...">
                </div>
                <div class="col-12">
                  <label class="form-label">Deskripsi *</label>
                  <textarea id="probDesc" class="form-control" rows="3" placeholder="Jelaskan masalah secara detail..."></textarea>
                </div>
                <div class="col-md-6">
                  <label class="form-label">Impact</label>
                  <select id="probImpact" class="form-select">
                    <option value="low">Low</option>
                    <option value="medium" selected>Medium</option>
                    <option value="high">High</option>
                    <option value="critical">Critical</option>
                  </select>
                </div>
                <div class="col-md-6">
                  <label class="form-label">Status</label>
                  <select id="probStatus" class="form-select">
                    <option value="open" selected>Open</option>
                    <option value="in_progress">In Progress</option>
                    <option value="resolved">Resolved</option>
                    <option value="ignored">Ignored</option>
                  </select>
                </div>
                <div class="col-12">
                  <label class="form-label">Rencana Tindak Lanjut</label>
                  <textarea id="probActionPlan" class="form-control" rows="2" placeholder="Langkah-langkah solusi..."></textarea>
                </div>
                <div class="col-md-6">
                  <label class="form-label">Target Penyelesaian</label>
                  <input type="date" id="probActionDeadline" class="form-control">
                </div>
                <div class="col-12">
                  <label class="form-label"><i class="fa-solid fa-check-circle me-1 text-success"></i>Catatan Solusi / Resolve Note</label>
                  <textarea id="probResolveNote" class="form-control" rows="2" placeholder="Isi jika masalah sudah terselesaikan..."></textarea>
                </div>
              </div>
            </form>
          </div>
          <div class="modal-footer">
            <button class="btn btn-secondary" data-bs-dismiss="modal">Batal</button>
            <button class="btn btn-accent" id="btnSaveProb"><i class="fa-solid fa-save me-1"></i>Simpan</button>
          </div>
        </div>
      </div>
    </div>`;
  }

  return { render, openProbModal, resolve, deleteProblem };
})();
