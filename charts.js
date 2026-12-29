// Charts on the home page and admin dashboard (data comes from the database).
(function () {
  const colours = ['#2b4fd8', '#7b3fe4', '#14a3a1', '#f0a020'];
  const text = () => getComputedStyle(document.body).color;
  const charts = [];

  const typeCanvas = document.getElementById('typeChart');
  if (typeCanvas) {
    const d = JSON.parse(typeCanvas.dataset.chart);
    charts.push(new Chart(typeCanvas, {
      type: 'doughnut',
      data: { labels: d.labels, datasets: [{ data: d.values, backgroundColor: colours, borderWidth: 0 }] },
      options: { maintainAspectRatio: false, plugins: { legend: { position: 'bottom' } } }
    }));
  }

  const statusCanvas = document.getElementById('statusChart');
  if (statusCanvas) {
    const d = JSON.parse(statusCanvas.dataset.chart);
    charts.push(new Chart(statusCanvas, {
      type: 'bar',
      data: { labels: d.labels, datasets: [
        { label: 'Active', data: d.active, backgroundColor: colours[0] },
        { label: 'Expired', data: d.expired, backgroundColor: '#c0445b' }] },
      options: { maintainAspectRatio: false, scales: { x: { stacked: true }, y: { stacked: true, ticks: { precision: 0 } } } }
    }));
  }

  function recolour() {
    Chart.defaults.color = text();
    charts.forEach(c => c.update());
  }
  recolour();
  document.addEventListener('themechange', recolour);
})();
