document.addEventListener('DOMContentLoaded', () => {
    const filterDate = document.getElementById('filter-date');
    const filterShift = document.getElementById('filter-shift');
    const btnToday = document.getElementById('btn-today');
    const btnTomorrow = document.getElementById('btn-tomorrow');
    const btnNewHandover = document.getElementById('btn-new-handover');
    
    const container = document.getElementById('handover-list-container');
    const modal = document.getElementById('modal-handover');
    const btnCloseModal = document.getElementById('btn-close-modal');
    const btnCancelForm = document.getElementById('btn-cancel-form');
    const form = document.getElementById('form-handover');
    
    const categorySelect = document.getElementById('input-category');
    const groupSop = document.getElementById('group-sop');
    const groupActivity = document.getElementById('group-activity');
    const groupEnv = document.getElementById('group-env');
    const groupTeams = document.getElementById('group-teams');

    // Default to today
    const todayStr = new Date().toISOString().split('T')[0];
    filterDate.value = todayStr;

    // Load handovers
    loadHandovers();

    // Event listeners
    filterDate.addEventListener('change', loadHandovers);
    filterShift.addEventListener('change', loadHandovers);

    btnToday.addEventListener('click', () => {
        filterDate.value = new Date().toISOString().split('T')[0];
        loadHandovers();
    });

    btnTomorrow.addEventListener('click', () => {
        const d = new Date();
        d.setDate(d.getDate() + 1);
        filterDate.value = d.toISOString().split('T')[0];
        loadHandovers();
    });

    btnNewHandover.addEventListener('click', () => openModal());

    btnCloseModal.addEventListener('click', closeModal);
    btnCancelForm.addEventListener('click', closeModal);

    categorySelect.addEventListener('change', toggleCategoryFields);

    form.addEventListener('submit', async (e) => {
        e.preventDefault();
        await saveHandover();
    });

    function toggleCategoryFields() {
        const category = categorySelect.value;
        if (category === 'Deployment') {
            groupSop.style.display = 'flex';
            groupEnv.style.display = 'flex';
            groupTeams.style.display = 'flex';
            groupActivity.style.display = 'none';
        } else {
            groupSop.style.display = 'none';
            groupEnv.style.display = 'none';
            groupTeams.style.display = 'none';
            groupActivity.style.display = 'flex';
        }
    }

    async function loadHandovers() {
        const date = filterDate.value;
        const shift = filterShift.value;

        try {
            const response = await fetch(`/api/handovers?date=${date}`);
            const data = await response.json();

            let items = data.data || [];

            if (shift !== 'ALL') {
                items = items.filter(item => item.shift === shift);
            }

            updateStats(items);
            renderHandoverCards(items);
        } catch (err) {
            console.error('Error fetching handovers:', err);
            container.innerHTML = `<div class="card-description">Failed to load handovers: ${err.message}</div>`;
        }
    }

    function updateStats(items) {
        document.getElementById('stat-total').textContent = items.length;
        document.getElementById('stat-done').textContent = items.filter(i => i.status === 'done').length;
        document.getElementById('stat-progress').textContent = items.filter(i => i.status === 'onprogress').length;
        document.getElementById('stat-pending').textContent = items.filter(i => i.status === 'pending').length;
    }

    function renderHandoverCards(items) {
        if (items.length === 0) {
            container.innerHTML = `<div class="handover-card"><p style="color: var(--text-muted); text-align: center;">No handovers found for the selected filter.</p></div>`;
            return;
        }

        container.innerHTML = items.map((item, index) => `
            <div class="handover-card">
                <div class="card-header">
                    <div>
                        <div style="font-size: 12px; color: var(--text-muted); margin-bottom: 4px;">#${index + 1} - ${item.handover_date.split('T')[0]}</div>
                        <h3 class="card-title">${escapeHtml(item.name)}</h3>
                    </div>
                    <div class="card-badges">
                        <span class="badge badge-cat">${item.category}</span>
                        <select onchange="updateStatus(${item.id}, this.value)" class="form-select btn-sm" style="font-weight: 600;">
                            <option value="pending" ${item.status === 'pending' ? 'selected' : ''}>🟡 Pending</option>
                            <option value="onprogress" ${item.status === 'onprogress' ? 'selected' : ''}>🔵 On Progress</option>
                            <option value="done" ${item.status === 'done' ? 'selected' : ''}>🟢 Done</option>
                            <option value="cancel" ${item.status === 'cancel' ? 'selected' : ''}>🔴 Cancel</option>
                        </select>
                    </div>
                </div>

                <div class="card-details">
                    ${item.sop_mop_link ? `<div><strong>SOP/MOP:</strong> <a href="${escapeHtml(item.sop_mop_link)}" target="_blank">View Document</a></div>` : ''}
                    ${item.activity_link ? `<div><strong>Link Activity:</strong> <a href="${escapeHtml(item.activity_link)}" target="_blank">View Activity</a></div>` : ''}
                    ${item.environment ? `<div><strong>Environment:</strong> ${escapeHtml(item.environment)}</div>` : ''}
                    <div><strong>PIC:</strong> ${escapeHtml(item.pic_phone)}</div>
                    ${item.teams_link ? `<div><strong>Teams:</strong> <a href="${escapeHtml(item.teams_link)}" target="_blank">Join Meeting</a></div>` : ''}
                    <div><strong>Shift:</strong> ${escapeHtml(item.shift)}</div>
                </div>

                <div class="card-description">
                    <strong>Description:</strong> ${escapeHtml(item.description)}
                </div>

                <div class="card-actions">
                    <button onclick="editItem(${item.id})" class="btn btn-secondary btn-sm">Edit</button>
                    <button onclick="deleteItem(${item.id})" class="btn btn-danger btn-sm">Delete</button>
                </div>
            </div>
        `).join('');
    }

    window.updateStatus = async (id, status) => {
        try {
            await fetch(`/api/handovers/${id}`, {
                method: 'PUT',
                headers: { 'Content-Type': 'application/json' },
                body: JSON.stringify({ status })
            });
            loadHandovers();
        } catch (err) {
            alert('Failed to update status: ' + err.message);
        }
    };

    window.deleteItem = async (id) => {
        if (!confirm('Are you sure you want to delete this handover entry?')) return;
        try {
            await fetch(`/api/handovers/${id}`, { method: 'DELETE' });
            loadHandovers();
        } catch (err) {
            alert('Failed to delete handover: ' + err.message);
        }
    };

    window.editItem = async (id) => {
        try {
            const res = await fetch(`/api/handovers/${id}`);
            const item = await res.json();
            openModal(item.data);
        } catch (err) {
            alert('Failed to load handover details: ' + err.message);
        }
    };

    function openModal(data = null) {
        form.reset();
        if (data) {
            document.getElementById('modal-title').textContent = 'Edit Handover Entry';
            document.getElementById('handover-id').value = data.id;
            document.getElementById('input-date').value = data.handover_date.split('T')[0];
            document.getElementById('input-category').value = data.category;
            document.getElementById('input-name').value = data.name;
            document.getElementById('input-sop').value = data.sop_mop_link || '';
            document.getElementById('input-activity').value = data.activity_link || '';
            document.getElementById('input-env').value = data.environment || 'Production';
            document.getElementById('input-pic').value = data.pic_phone;
            document.getElementById('input-teams').value = data.teams_link || 'https://bbri.id/Deployment1';
            document.getElementById('input-shift').value = data.shift;
            document.getElementById('input-status').value = data.status;
            document.getElementById('input-description').value = data.description;
        } else {
            document.getElementById('modal-title').textContent = 'New Handover Entry';
            document.getElementById('handover-id').value = '';
            document.getElementById('input-date').value = filterDate.value;
        }
        toggleCategoryFields();
        modal.classList.remove('hidden');
    }

    function closeModal() {
        modal.classList.add('hidden');
    }

    async function saveHandover() {
        const id = document.getElementById('handover-id').value;
        const payload = {
            handover_date: document.getElementById('input-date').value,
            category: document.getElementById('input-category').value,
            name: document.getElementById('input-name').value,
            sop_mop_link: document.getElementById('input-sop').value || null,
            activity_link: document.getElementById('input-activity').value || null,
            environment: document.getElementById('input-env').value || null,
            pic_phone: document.getElementById('input-pic').value,
            teams_link: document.getElementById('input-teams').value || null,
            shift: document.getElementById('input-shift').value,
            status: document.getElementById('input-status').value,
            description: document.getElementById('input-description').value
        };

        const method = id ? 'PUT' : 'POST';
        const url = id ? `/api/handovers/${id}` : '/api/handovers';

        try {
            await fetch(url, {
                method,
                headers: { 'Content-Type': 'application/json' },
                body: JSON.stringify(payload)
            });
            closeModal();
            loadHandovers();
        } catch (err) {
            alert('Failed to save handover: ' + err.message);
        }
    }

    function escapeHtml(str) {
        if (!str) return '';
        return String(str)
            .replace(/&/g, '&amp;')
            .replace(/</g, '&lt;')
            .replace(/>/g, '&gt;')
            .replace(/"/g, '&quot;');
    }
});
