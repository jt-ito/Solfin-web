import escapeHtml from 'escape-html';

import loading from 'components/loading/loading';
import { getCurrentItemId, setCurrentItemId } from 'scripts/editorsidebar';

import './edititemmetadata.scss';

function renderEmptyState(container) {
    container.innerHTML = `
        <div class="metaEmptyState">
            <div class="metaEmptyIcon">
                <span class="material-icons folder" aria-hidden="true"></span>
            </div>
            <h3 class="metaEmptyTitle">No item selected</h3>
            <p class="metaEmptySub">Browse your libraries and folders on the left to inspect and edit metadata.</p>
        </div>
    `;
}

function updateBreadcrumbs(view, pathParts) {
    const breadcrumbsEl = view.querySelector('.metaBreadcrumbs');
    if (!breadcrumbsEl) {
        return;
    }

    const parts = pathParts && pathParts.length ? pathParts : ['Media Folders'];
    breadcrumbsEl.innerHTML = parts
        .map((label, idx) => {
            const isLast = idx === parts.length - 1;
            const sep = idx > 0 ? '<span class="material-icons metaCrumbSep chevron_right" aria-hidden="true"></span>' : '';
            return `${sep}<span class="metaCrumb${isLast ? ' is-current' : ''}">${escapeHtml(label)}</span>`;
        })
        .join('');
}

function reload(context, itemId) {
    loading.show();
    const contentEl = context.querySelector('.editPageInnerContent');

    if (itemId) {
        import('components/metadataEditor/metadataEditor').then(({ default: metadataEditor }) => {
            metadataEditor.embed(contentEl, itemId, ApiClient.serverInfo().Id);
        });
    } else {
        renderEmptyState(contentEl);
        updateBreadcrumbs(context, ['Media Folders']);
        loading.hide();
    }
}

export default function (view) {
    view.addEventListener('viewshow', function () {
        reload(this, getCurrentItemId());
    });

    setCurrentItemId(null);

    const treeEl = view.querySelector('.libraryTree');
    const searchInput = view.querySelector('.metaExplorerSearch');

    if (searchInput) {
        searchInput.addEventListener('input', function () {
            const term = this.value.trim().toLowerCase();
            const nodes = treeEl.querySelectorAll('li.jstree-node');
            for (const node of nodes) {
                if (!term) {
                    node.style.display = '';
                    continue;
                }
                const text = (node.textContent || '').toLowerCase();
                node.style.display = text.includes(term) ? '' : 'none';
            }
        });
    }

    treeEl.addEventListener('itemclicked', function (event) {
        const data = event.detail;
        const selectedEl = treeEl.querySelector('.jstree-clicked');
        const crumbs = [];
        let li = selectedEl?.closest('li.jstree-node');
        while (li) {
            const anchor = li.querySelector(':scope > a.jstree-anchor');
            const label = anchor?.textContent?.trim();
            if (label) {
                crumbs.unshift(label);
            }
            li = li.parentElement?.closest('li.jstree-node');
        }
        if (crumbs.length) {
            updateBreadcrumbs(view, crumbs);
        }

        if (data.id != getCurrentItemId()) {
            setCurrentItemId(data.id);
            reload(view, data.id);
        }
    });
}
