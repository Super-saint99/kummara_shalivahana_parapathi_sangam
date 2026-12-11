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
  'Share Amount',
  'Loan Date',
  'Loan Amount',
  'Loan Closing Date'
];;

function formatValue(value) {
  if (value === null || value === undefined || value === '') return '—';
  if (typeof value === 'number') return value.toLocaleString('en-IN');
  return String(value);
}

function addCell(row, value) {
  const cell = document.createElement('td');
  cell.textContent = formatValue(value);
  row.appendChild(cell);
}

function normalizeRole(role) {
  return String(role || '')
    .toLowerCase()
    .replace(/[^a-z]/g, '')
    .replace(/^asst/, 'assistant');
}

function getDisplayPhotoUrl(url) {
  if (!url) return '';

  const match = url.match(/(?:\/file\/d\/|[?&]id=)([a-zA-Z0-9_-]+)/);

  return match
    ? `https://drive.google.com/thumbnail?id=${match[1]}&sz=w400`
    : url;
}

function loadCommittee(committee) {
  const cards = document.querySelectorAll('.committee-grid .profile-card');

  cards.forEach(card => {
    const heading = card.querySelector('h3');
    const nameElement = card.querySelector('.profile-name');
    const image = card.querySelector('.profile-photo');

    if (!heading || !nameElement || !image) return;

    // Save the local HTML image path as a fallback.
    const fallbackPhoto = image.getAttribute('src');

    const cardRole = normalizeRole(heading.textContent);
    const member = committee.find(person =>
      normalizeRole(person.role) === cardRole
    );

    if (!member) {
      console.warn('No public committee entry matched:', heading.textContent);
      return; // Keep the existing local photo and name.
    }

    if (member.name) {
      nameElement.textContent = member.name;
    }

    if (member.photoUrl) {
      image.onerror = function() {
        console.error('Public photo failed to load:', member.role, member.photoUrl);

        // Try the local photo instead of hiding the image.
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

function loadPublicData() {
  const callbackName = 'sangamPublicDataCallback';

  window[callbackName] = function(data) {
    delete window[callbackName];

    if (data && Array.isArray(data.committee)) {
      console.log('Public committee data:', data.committee);
      loadCommittee(data.committee);
    } else {
      console.error('Committee data is missing or in the wrong format:', data);
    }

    const members = data && data.members;

    if (!Array.isArray(members)) {
      console.error('Public member data is missing or in the wrong format:', data);
      if (statusMessage) {
        statusMessage.textContent = 'Could not load public member data.';
      }
      return;
    }

    if (tableBody && statusMessage) {
      tableBody.replaceChildren();

      members.forEach(record => {
        const row = document.createElement('tr');
        publicColumns.forEach(column => addCell(row, record[column]));
        tableBody.appendChild(row);
      });

      statusMessage.textContent =
        `Showing ${members.length} public member record(s).`;
    }
  };

  const script = document.createElement('script');
  script.src = PUBLIC_DATA_URL + '?callback=' + callbackName;
  script.onerror = function() {
    console.error('Could not load public Apps Script endpoint.');
    if (statusMessage) {
      statusMessage.textContent = 'Could not load public data.';
    }
    delete window[callbackName];
  };

  document.head.appendChild(script);
}
loadPublicData();
