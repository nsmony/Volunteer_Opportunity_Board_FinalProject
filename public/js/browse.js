document.addEventListener('DOMContentLoaded', () => {
  const loadMoreBtn = document.getElementById('loadMoreBtn');
  const opportunityGrid = document.getElementById('opportunityGrid');

  if (!loadMoreBtn || !opportunityGrid) return;

  loadMoreBtn.addEventListener('click', async () => {
    const nextPage = loadMoreBtn.dataset.nextPage;

    loadMoreBtn.disabled = true;
    loadMoreBtn.textContent = 'Loading...';

    try {
      const url = new URL(window.location.href);
      url.searchParams.set('page', nextPage);
      url.searchParams.set('partial', '1');

      const response = await fetch(url);

      if (!response.ok) {
        throw new Error('Could not load more opportunities.');
      }

      const html = await response.text();

      const template = document.createElement('template');
      template.innerHTML = html.trim();

      const wrapper = template.content.firstElementChild;

      if (!wrapper) {
        throw new Error('No opportunities were returned.');
      }

      // Read this before moving the wrapper.
      const hasMore = wrapper.dataset.hasMore === 'true';

      // Append the new cards without replacing existing cards.
      opportunityGrid.append(...wrapper.children);

      if (hasMore) {
        loadMoreBtn.dataset.nextPage = Number(nextPage) + 1;
        loadMoreBtn.disabled = false;
        loadMoreBtn.textContent = 'Load More';
      } else {
        loadMoreBtn.remove();
      }

    } catch (error) {
      console.error(error);
      loadMoreBtn.disabled = false;
      loadMoreBtn.textContent = 'Try Again';
    }
  });
});
