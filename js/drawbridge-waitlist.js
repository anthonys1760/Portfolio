(function () {
	var form = document.getElementById('waitlist-form');
	if (!form) return;

	var statusEl = document.getElementById('waitlist-status');
	var submit = document.getElementById('waitlist-submit');

	function setStatus(msg, kind) {
		if (!statusEl) return;
		statusEl.textContent = msg;
		statusEl.className = 'v2-waitlist-status' + (kind ? ' ' + kind : '');
	}

	form.addEventListener('submit', function (e) {
		e.preventDefault();

		var gotcha = form.querySelector('input[name="_gotcha"]');
		if (gotcha && gotcha.value) return;

		if (submit) submit.disabled = true;
		setStatus('Joining…', 'pending');

		fetch(form.action, {
			method: 'POST',
			headers: { Accept: 'application/json' },
			body: new FormData(form)
		})
			.then(function (res) {
				return res.json().then(function (data) {
					return { ok: res.ok && data && data.ok !== false, data: data };
				}, function () {
					return { ok: res.ok };
				});
			})
			.then(function (result) {
				if (!result.ok) throw new Error('submit failed');
				form.reset();
				setStatus("You're on the list. I'll be in touch.", 'success');
			})
			.catch(function () {
				setStatus("Couldn't join the list. Please try again.", 'error');
			})
			.then(function () {
				if (submit) submit.disabled = false;
			});
	});
})();
