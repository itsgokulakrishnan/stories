(() => {
  const numberPattern = /[₹$€£]?\d[\d,]*(?:\.\d+)?(?:%|\+)?/g;
  const ignoredElements = "script, style, noscript, textarea, option, svg, math";

  function wrapTextNode(textNode) {
    const text = textNode.data;
    if (!/\d/.test(text)) return;

    numberPattern.lastIndex = 0;
    const fragment = document.createDocumentFragment();
    let lastIndex = 0;
    let match;
    let hasNumber = false;

    while ((match = numberPattern.exec(text)) !== null) {
      hasNumber = true;
      if (match.index > lastIndex) {
        fragment.append(document.createTextNode(text.slice(lastIndex, match.index)));
      }

      const number = document.createElement("span");
      number.className = "stories-number";
      number.textContent = match[0];
      fragment.append(number);
      lastIndex = numberPattern.lastIndex;
    }

    if (!hasNumber) return;
    if (lastIndex < text.length) {
      fragment.append(document.createTextNode(text.slice(lastIndex)));
    }
    textNode.parentNode.replaceChild(fragment, textNode);
  }

  function wrapNumbers(root) {
    const walker = document.createTreeWalker(root, NodeFilter.SHOW_TEXT, {
      acceptNode(textNode) {
        const parent = textNode.parentElement;
        if (
          !parent ||
          parent.closest(".stories-number") ||
          parent.closest(ignoredElements) ||
          !/\d/.test(textNode.data)
        ) {
          return NodeFilter.FILTER_REJECT;
        }
        return NodeFilter.FILTER_ACCEPT;
      },
    });
    const textNodes = [];
    while (walker.nextNode()) textNodes.push(walker.currentNode);
    textNodes.forEach(wrapTextNode);
  }

  function start() {
    if (!document.body) return;
    wrapNumbers(document.body);

    new MutationObserver((mutations) => {
      for (const mutation of mutations) {
        if (mutation.type === "characterData") {
          wrapTextNode(mutation.target);
        } else {
          mutation.addedNodes.forEach((node) => {
            if (node.nodeType === Node.TEXT_NODE) {
              wrapTextNode(node);
            } else if (node.nodeType === Node.ELEMENT_NODE) {
              wrapNumbers(node);
            }
          });
        }
      }
    }).observe(document.body, {
      childList: true,
      characterData: true,
      subtree: true,
    });
  }

  if (document.readyState === "loading") {
    document.addEventListener("DOMContentLoaded", start, { once: true });
  } else {
    start();
  }
})();
