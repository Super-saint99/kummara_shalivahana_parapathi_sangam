
const PUBLIC_DATA_URL =
  'https://script.google.com/macros/s/AKfycbwHMd0ksdrkFFicWi7-uChb0NqYLqS9zMkpOHB8ToLmwQcvLGnQzOCqBnSzDHgi7hriKQ/exec';

const tableBody = document.getElementById('members-table-body');
const statusMessage = document.getElementById('members-status');
const currentYear = document.getElementById('current-year');

if (currentYear) {
  currentYear.textContent = new Date().getFullYear();
}

const publicColumns = [
  'Member ID',
  'Full Name',
  'Joining Date',
  'Share Amount'
];

// Format dates, times and amounts.
function formatValue(value) {
  if (value === null || value === undefined || value === '') {
    return '—';
  }

  if (typeof value === 'string' && value.includes('T')) {
    const date = new Date(value);

    if (!isNaN(date.getTime())) {
      const formattedDate = date.toLocaleDateString('en-GB', {
        day: '2-digit',
        month: '2-digit',
        year: 'numeric',
        timeZone: 'Asia/Kolkata'
      });

      const formattedTime = date.toLocaleTimeString('en-IN', {
        hour: '2-digit',
        minute: '2-digit',
        hour12: true,
        timeZone: 'Asia/Kolkata'
      });

      return `${formattedDate} | ${formattedTime}`;
    }
  }

  if (typeof value === 'number') {
    return value.toLocaleString('en-IN');
  }

  return String(value);
}

// Add a table cell safely.
function addCell(row, value) {
  const cell = document.createElement('td');
  cell.textContent = formatValue(value);
  row.appendChild(cell);
}

// Match committee designations.
function normalizeRole(role) {
  return String(role || '')
    .toLowerCase()
    .replace(/[^a-z]/g, '')
    .replace(/^asst/, 'assistant');
}

// Convert Google Drive photo links.
function getDisplayPhotoUrl(url) {
  if (!url) return '';

  const match = url.match(
    /(?:\/file\/d\/|[?&]id=)([a-zA-Z0-9_-]+)/
  );

  return match
    ? `https://drive.google.com/thumbnail?id=${match[1]}&sz=w400`
    : url;
}

// Load committee names and photographs.
function loadCommittee(committee) {
  const cards = document.querySelectorAll(
    '.committee-grid .profile-card'
  );

  cards.forEach(card => {
    const heading = card.querySelector('h3');
    const nameElement = card.querySelector('.profile-name');
    const image = card.querySelector('.profile-photo');

    if (!heading || !nameElement || !image) return;

    const fallbackPhoto = image.getAttribute('src');
    const cardRole = normalizeRole(heading.textContent);

    const member = committee.find(person =>
      normalizeRole(person.role) === cardRole
    );

    if (!member) return;

    if (member.name) {
      nameElement.textContent = member.name;
    }

    if (member.photoUrl) {
      image.onerror = function() {
        console.error('Public photo failed:', member.photoUrl);
        image.onerror = null;
        image.src = fallbackPhoto;
        image.style.visibility = 'visible';
      };

      image.onload = function() {
        image.style.visibility = 'visible';
      };

      image.src = getDisplayPhotoUrl(member.photoUrl);
    }
  });
}

// Load public data from Google Apps Script.
function loadPublicData() {
  const callbackName = 'sangamPublicDataCallback';

  let completed = false;

  const timeout = setTimeout(() => {
    if (completed) return;

    completed = true;

    console.error('Public data request timed out.');

    if (statusMessage) {
      statusMessage.textContent =
        'Public data request timed out. Please refresh.';
    }

    delete window[callbackName];
  }, 20000);

  window[callbackName] = function(data) {
    if (completed) return;

    completed = true;
    clearTimeout(timeout);
    delete window[callbackName];

    console.log('Received public data:', data);

    if (data && Array.isArray(data.committee)) {
      loadCommittee(data.committee);
    }

    const members = data && data.members;

    if (!Array.isArray(members)) {
      console.error('Invalid members response:', data);

      if (statusMessage) {
        statusMessage.textContent =
          'Public member data format is invalid.';
      }

      return;
    }

    if (tableBody) {
      tableBody.replaceChildren();

      members.forEach(record => {
        const row = document.createElement('tr');

        publicColumns.forEach(column => {
          addCell(row, record[column]);
        });

        tableBody.appendChild(row);
      });
    }

    if (statusMessage) {
      statusMessage.textContent =
        `Showing ${members.length} public member record(s).`;
    }
  };

  const script = document.createElement('script');

  script.src =
    PUBLIC_DATA_URL +
    '?callback=' +
    encodeURIComponent(callbackName);

  script.onerror = function() {
    if (completed) return;

    completed = true;
    clearTimeout(timeout);
    delete window[callbackName];

    console.error('Could not load public Apps Script endpoint.');

    if (statusMessage) {
      statusMessage.textContent =
        'Could not connect to public member data.';
    }
  };

  document.head.appendChild(script);
}

// Start loading.
loadPublicData();
if ("serviceWorker" in navigator) {
  window.addEventListener("load", () => {
    navigator.serviceWorker.register("./sw.js")
      .then(() => console.log("Sangam app ready"))
      .catch(error => console.error("PWA error:", error));
  });
}
