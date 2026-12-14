(() => {
  const storageKey = 'playground-project-order-v1';
  const groups = [
    {id: 'learning-resources', title: 'Learning resources', projects: ['papers', 'computing', 'aqa-physics', 'r-lab']},
    {id: 'physics-astronomy', title: 'Physics & astronomy', projects: ['electron', 'motion', 'terminal-velocity', 'momentum', 'moments', 'capacitor', 'stellar', 'vectors', 'waves']},
    {id: 'tools-data', title: 'Tools & data', projects: ['birds', 'audio', 'revolve', 'quickdraw', 'temperature', 'least-squares', 'school-days']},
    {id: 'mindful-spaces', title: 'Mindful spaces', projects: ['stillroom']},
    {id: 'games', title: 'Games', projects: ['moonward', 'idlebound']}
  ];
  const sourceGrid = document.querySelector('.collection > .projects');
  const status = document.querySelector('.order-status');
  const cards = new Map(Array.from(sourceGrid.querySelectorAll('.project'), card => {
    const key = card.classList[1];
    return [key, card];
  }));
  const allowedKeys = new Set(groups.flatMap(group => group.projects));
  if (cards.size !== allowedKeys.size || [...allowedKeys].some(key => !cards.has(key))) {
    throw new Error('Every Playground project must be assigned to exactly one homepage section.');
  }

  let savedOrder = null;
  try {
    const storedOrder = window.localStorage.getItem(storageKey);
    if (storedOrder) savedOrder = JSON.parse(storedOrder);
  } catch {
    status.textContent = 'Your saved project order could not be read. The default order is shown.';
  }

  const validSavedOrder = savedOrder && groups.every(group => {
    const order = savedOrder[group.id];
    return Array.isArray(order)
      && order.length === group.projects.length
      && new Set(order).size === group.projects.length
      && order.every(key => group.projects.includes(key));
  });
  if (savedOrder && !validSavedOrder) {
    status.textContent = 'Your saved project order is invalid. The default order is shown.';
  }

  const orderedKeys = group => validSavedOrder ? savedOrder[group.id] : group.projects;
  const sectionList = document.createElement('div');
  sectionList.className = 'project-sections';

  for (const group of groups) {
    const section = document.createElement('section');
    section.className = 'project-section';
    section.id = group.id;
    section.dataset.section = group.id;
    section.setAttribute('aria-labelledby', `${group.id}-title`);

    const heading = document.createElement('h2');
    heading.className = 'project-section-heading';
    heading.id = `${group.id}-title`;
    heading.append(document.createTextNode(group.title));
    const count = document.createElement('span');
    count.textContent = String(group.projects.length);
    heading.append(count);

    const grid = document.createElement('div');
    grid.className = 'projects';
    grid.setAttribute('aria-label', `${group.title} projects`);

    for (const key of orderedKeys(group)) {
      const card = cards.get(key);
      const title = card.querySelector('h3').textContent.trim();
      const item = document.createElement('div');
      item.className = 'project-item';
      item.dataset.project = key;
      item.append(card);

      const controls = document.createElement('div');
      controls.className = 'project-order';
      controls.setAttribute('role', 'group');
      controls.setAttribute('aria-label', `Reorder ${title}`);
      const label = document.createElement('span');
      label.className = 'project-order-label';
      label.textContent = 'Reorder';
      controls.append(label);
      for (const [direction, symbol, action] of [[-1, '↑', 'earlier'], [1, '↓', 'later']]) {
        const button = document.createElement('button');
        button.type = 'button';
        button.dataset.direction = String(direction);
        button.textContent = symbol;
        button.setAttribute('aria-label', `Move ${title} ${action} in ${group.title}`);
        controls.append(button);
      }
      item.append(controls);
      grid.append(item);
    }

    section.append(heading, grid);
    sectionList.append(section);
    updateControls(section);
  }

  sourceGrid.replaceWith(sectionList);

  sectionList.addEventListener('click', event => {
    const button = event.target.closest('button[data-direction]');
    if (!button) return;

    const section = button.closest('.project-section');
    const items = Array.from(section.querySelectorAll('.project-item'));
    const movedItem = button.closest('.project-item');
    const direction = Number(button.dataset.direction);
    const currentIndex = items.indexOf(movedItem);
    const nextIndex = currentIndex + direction;
    if (nextIndex < 0 || nextIndex >= items.length) return;

    [items[currentIndex], items[nextIndex]] = [items[nextIndex], items[currentIndex]];
    const grid = section.querySelector('.projects');
    items.forEach(item => grid.append(item));
    updateControls(section);
    (button.disabled ? movedItem.querySelector(`[data-direction="${-direction}"]`) : button).focus();

    if (saveOrder()) {
      const title = movedItem.querySelector('h3').textContent.trim();
      const position = direction < 0 ? 'earlier' : 'later';
      const sectionTitle = section.querySelector('h2').firstChild.textContent.trim();
      status.textContent = `${title} moved ${position} within ${sectionTitle}.`;
    }
  });

  function updateControls(section) {
    const items = Array.from(section.querySelectorAll('.project-item'));
    items.forEach((item, index) => {
      item.querySelector('[data-direction="-1"]').disabled = index === 0;
      item.querySelector('[data-direction="1"]').disabled = index === items.length - 1;
    });
  }

  function saveOrder() {
    const order = Object.fromEntries(groups.map(group => [
      group.id,
      Array.from(sectionList.querySelector(`#${group.id} .projects`).children, item => item.dataset.project)
    ]));
    try {
      window.localStorage.setItem(storageKey, JSON.stringify(order));
      return true;
    } catch {
      status.textContent = 'The new order could not be saved and may reset when you leave this page.';
      return false;
    }
  }
})();
