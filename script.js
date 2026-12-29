// 1. Find the parts of the page we need
const cards = document.getElementById('cards');
const search = document.getElementById('search');
const filters = document.getElementById('filters');
const themeButton = document.getElementById('themeButton');

// 2. Remember the chosen filter and the saved cards
let chosenType = 'all';
let saved = JSON.parse(localStorage.getItem('saved')) || [];

// 3. Show the cards that match the filter and the search box
function showCards() {
  const word = search.value.toLowerCase();

  const matches = benefits.filter(function (item) {
    const typeOk = chosenType === 'all' || item.type === chosenType ||
      (chosenType === 'saved' && saved.includes(item.id));
    const wordOk = (item.title + ' ' + item.about).toLowerCase().includes(word);
    return typeOk && wordOk;
  });

  cards.innerHTML = matches.map(makeCard).join('') || '<p>Nothing found.</p>';
}

// 4. Build the HTML for one card
function makeCard(item) {
  let dateLine = '';
  if (item.lastDate) {
    const closed = new Date(item.lastDate + 'T23:59:59+05:30') < new Date();
    dateLine = '<p><b>Last date:</b> ' + item.lastDate + (closed ? ' (Closed)' : '') + '</p>';
  }
  return `
    <article class="card">
      <span class="small">${item.type}</span>
      <h3>${item.title}</h3>
      <p>${item.about}</p>
      <p><b>Benefit:</b> ${item.benefit}</p>
      ${item.who ? '<p><b>Who can apply:</b> ' + item.who + '</p>' : ''}
      ${dateLine}
      <p class="small">${item.checked} · <a href="${item.source}" target="_blank" rel="noopener">Source</a></p>
      <a href="${item.link}" target="_blank" rel="noopener">Official site</a>
      <button data-id="${item.id}">${saved.includes(item.id) ? 'Remove' : 'Save'}</button>
    </article>`;
}

// 5. Filter buttons
filters.addEventListener('click', function (event) {
  if (!event.target.dataset.type) return;
  chosenType = event.target.dataset.type;
  filters.querySelector('.active').classList.remove('active');
  event.target.classList.add('active');
  showCards();
});

// 6. Save and Remove buttons
cards.addEventListener('click', function (event) {
  const id = Number(event.target.dataset.id);
  if (!id) return;
  saved = saved.includes(id) ? saved.filter(x => x !== id) : [...saved, id];
  localStorage.setItem('saved', JSON.stringify(saved));
  showCards();
});

// 7. Search and dark mode
search.addEventListener('input', showCards);
themeButton.addEventListener('click', function () {
  const dark = document.body.classList.toggle('dark');
  themeButton.textContent = dark ? 'Light mode' : 'Dark mode';
});

showCards();
