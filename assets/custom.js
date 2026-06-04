document.addEventListener('DOMContentLoaded', function () {

  // 1. Strip ?variant= from the URL so no variant is deep-linked
  const url = new URL(window.location.href);
  if (url.searchParams.has('variant')) {
    url.searchParams.delete('variant');
    window.history.replaceState({}, '', url.toString());
  }

  // 2. Impact theme uses block-swatch / pill buttons with an "is-selected" class
  document.querySelectorAll('.block-swatch__item, .pill__item').forEach(function (btn) {
    btn.classList.remove('is-selected');
    btn.removeAttribute('aria-checked');
    btn.setAttribute('aria-checked', 'false');
  });

  // 3. Disable Add to Cart until a full selection is made
  const addToCartBtn = document.querySelector('button[name="add"]');
  if (addToCartBtn) {
    addToCartBtn.disabled = true;
  }

  // 4. Re-enable Add to Cart when user makes a selection
  document.querySelectorAll('.block-swatch__item, .pill__item').forEach(function (btn) {
    btn.addEventListener('click', function () {
      // small delay to let Impact's own JS update state first
      setTimeout(function () {
        const allOptions = document.querySelectorAll('variant-picker fieldset');
        let allSelected = true;
        allOptions.forEach(function (fieldset) {
          const checked = fieldset.querySelector('[aria-checked="true"], input:checked');
          if (!checked) allSelected = false;
        });
        if (addToCartBtn) addToCartBtn.disabled = !allSelected;
      }, 50);
    });
  });

});