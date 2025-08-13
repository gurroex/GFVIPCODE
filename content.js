console.log("Content script loaded.");

// Debounce function to limit the rate of API calls
function debounce(func, delay) {
  let timeout;
  return function(...args) {
    const context = this;
    clearTimeout(timeout);
    timeout = setTimeout(() => func.apply(context, args), delay);
  };
}

// Function to check the text
function checkText(text) {
  console.log("Checking text:", text);

  const params = new URLSearchParams();
  params.append('text', text);
  params.append('language', 'auto');

  fetch('https://api.languagetool.org/v2/check', {
    method: 'POST',
    body: params
  })
  .then(response => response.json())
  .then(data => {
    console.log("API Response:", data);
    highlightErrors(data.matches);
  })
  .catch(error => {
    console.error('Error checking text:', error);
  });
}

// Debounced version of the checkText function
const debouncedCheckText = debounce(checkText, 1000);

// Function to handle input events on the compose window
function handleInput(event) {
  const composeWindow = event.target;
  const text = composeWindow.innerText;
  debouncedCheckText(text);
}

// Use a MutationObserver to detect when the compose window is added to the DOM
const observer = new MutationObserver((mutationsList, observer) => {
  for (const mutation of mutationsList) {
    if (mutation.type === 'childList') {
      const composeWindow = document.querySelector('div[aria-label="Message Body"]');
      if (composeWindow) {
        console.log("Compose window found.");
        composeWindow.addEventListener('input', handleInput);
        // We found the compose window, so we can stop observing
        observer.disconnect();
      }
    }
  }
});

function highlightErrors(matches) {
  const composeWindow = document.querySelector('div[aria-label="Message Body"]');
  if (!composeWindow) return;

  let text = composeWindow.innerText;
  let newHtml = text;

  for (let i = matches.length - 1; i >= 0; i--) {
    const match = matches[i];
    const offset = match.offset;
    const length = match.length;
    const suggestions = match.replacements.map(r => r.value).join(',');

    const errorText = text.substring(offset, offset + length);
    const highlightedText = `<span class="lt-error" data-suggestions="${suggestions}">${errorText}</span>`;

    newHtml = newHtml.substring(0, offset) + highlightedText + newHtml.substring(offset + length);
  }

  // To avoid losing the cursor position, we can try to save and restore the selection.
  // This is a complex problem and this simple implementation might not work perfectly.
  const selection = window.getSelection();
  const range = selection.rangeCount > 0 ? selection.getRangeAt(0) : null;
  const startOffset = range ? range.startOffset : 0;

  composeWindow.innerHTML = newHtml;

  // Restore cursor position - this is a naive implementation
  if (range) {
    try {
        const newRange = document.createRange();
        // This is tricky because the DOM has changed.
        // We'll just place the cursor at the last known offset.
        if (composeWindow.childNodes.length > 0) {
            const textNode = composeWindow.childNodes[0];
            const newOffset = Math.min(startOffset, textNode.length);
            newRange.setStart(textNode, newOffset);
            newRange.collapse(true);
            selection.removeAllRanges();
            selection.addRange(newRange);
        }
    } catch (e) {
        console.error("Could not restore cursor position", e);
    }
  }
}

// Tooltip element
let tooltip = null;

function showTooltip(span) {
  if (!tooltip) {
    tooltip = document.createElement('div');
    tooltip.className = 'lt-tooltip';
    document.body.appendChild(tooltip);
  }

  const suggestions = span.dataset.suggestions.split(',');
  if (suggestions.length === 0 || (suggestions.length === 1 && suggestions[0] === '')) {
    return;
  }

  tooltip.innerHTML = '';
  suggestions.forEach(suggestion => {
    const suggestionEl = document.createElement('button');
    suggestionEl.className = 'lt-suggestion';
    suggestionEl.textContent = suggestion;
    suggestionEl.addEventListener('click', () => {
      span.replaceWith(document.createTextNode(suggestion));
      hideTooltip();
    });
    tooltip.appendChild(suggestionEl);
  });

  const rect = span.getBoundingClientRect();
  tooltip.style.left = `${rect.left + window.scrollX}px`;
  tooltip.style.top = `${rect.bottom + window.scrollY}px`;
  tooltip.style.display = 'block';
}

function hideTooltip() {
  if (tooltip) {
    tooltip.style.display = 'none';
  }
}

// Event delegation for tooltips
document.body.addEventListener('mouseover', (event) => {
  if (event.target.classList.contains('lt-error')) {
    showTooltip(event.target);
  }
});

document.body.addEventListener('mouseout', (event) => {
  if (event.target.classList.contains('lt-error')) {
    // Hide with a delay to allow moving to the tooltip
    setTimeout(() => {
        if (tooltip && !tooltip.matches(':hover')) {
            hideTooltip();
        }
    }, 300);
  }
});

// Add styles for the tooltip
const style = document.createElement('style');
style.innerHTML = `
  .lt-error {
    background-color: #ffcdd2;
    cursor: pointer;
  }
  .lt-tooltip {
    position: absolute;
    background-color: #fff;
    border: 1px solid #ccc;
    padding: 5px;
    z-index: 10000;
    display: none;
  }
  .lt-suggestion {
    display: block;
    width: 100%;
    background: none;
    border: none;
    text-align: left;
    padding: 5px;
    cursor: pointer;
  }
  .lt-suggestion:hover {
    background-color: #f0f0f0;
  }
`;
document.head.appendChild(style);


// Start observing the document body for changes
observer.observe(document.body, { childList: true, subtree: true });
