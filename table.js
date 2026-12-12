import { data, faultTypes } from './data.js';

/**
 * Exact dataset column order matching the <thead> columns in index.html.
 */
const DISPLAY_FIELDS = [
    'Pixels_Areas',
    'X_Perimeter',
    'Y_Perimeter',
    'Sum_of_Luminosity',
    'Minimum_of_Luminosity',
    'Maximum_of_Luminosity',
    'Steel_Plate_Thickness',
    'Fault_Type'
];

const RECORDS_PER_PAGE = 10;

const state = {
    searchQuery: '',
    selectedFault: 'all',
    currentPage: 1
};

let isTableInitialized = false;

/**
 * Safely escapes HTML special characters for any string context.
 */
function escapeHTML(value) {
    return String(value)
        .replace(/&/g, '&amp;')
        .replace(/</g, '&lt;')
        .replace(/>/g, '&gt;')
        .replace(/"/g, '&quot;')
        .replace(/'/g, '&#39;');
}

/**
 * Formats a dataset field value cleanly for display without mutating source data.
 */
function formatCellValue(value, fieldName) {
    if (value === null || value === undefined || value === '') {
        return '--';
    }
    if (fieldName !== 'Fault_Type') {
        const numericValue = Number(value);
        if (Number.isFinite(numericValue)) {
            return numericValue.toLocaleString();
        }
    }
    return String(value);
}

/**
 * Filters records without mutating the imported `data` array.
 * Combines fault type filtering and multi-column search.
 */
function getFilteredRecords() {
    if (!Array.isArray(data)) {
        return [];
    }

    const normalizedQuery = state.searchQuery.trim().toLowerCase();

    return data.filter(record => {
        if (!record) {
            return false;
        }

        // Fault type filter check
        if (state.selectedFault !== 'all' && record.Fault_Type !== state.selectedFault) {
            return false;
        }

        // Search across all eight displayed fields
        if (!normalizedQuery) {
            return true;
        }

        return DISPLAY_FIELDS.some(field => {
            const rawValue = record[field];
            if (rawValue === null || rawValue === undefined) {
                return false;
            }
            const rawText = String(rawValue).toLowerCase();
            const formattedText = formatCellValue(rawValue, field).toLowerCase();
            return rawText.includes(normalizedQuery) || formattedText.includes(normalizedQuery);
        });
    });
}

/**
 * Populates the fault type dropdown options dynamically from `faultTypes`.
 */
function populateFaultFilter(selectEl) {
    if (!selectEl || !Array.isArray(faultTypes)) {
        return;
    }

    // Rebuild options cleanly to prevent duplicates
    selectEl.innerHTML = '';

    const defaultOption = document.createElement('option');
    defaultOption.value = 'all';
    defaultOption.textContent = 'All Fault Types';
    selectEl.appendChild(defaultOption);

    faultTypes.forEach(type => {
        const option = document.createElement('option');
        option.value = type;
        option.textContent = type;
        selectEl.appendChild(option);
    });
}

/**
 * Populates KPI summary cards and dataset status indicators dynamically from `data`.
 */
function populateDashboardMetrics() {
    if (!Array.isArray(data) || !Array.isArray(faultTypes)) {
        return;
    }

    const totalInspectionsEl = document.getElementById('totalInspections');
    const totalFaultTypesEl = document.getElementById('totalFaultTypes');
    const mostFrequentFaultEl = document.getElementById('mostFrequentFault');
    const avgPlateThicknessEl = document.getElementById('avgPlateThickness');
    const datasetStatusTextEl = document.getElementById('datasetStatusText');
    const infoActiveScopeEl = document.getElementById('infoActiveScope');

    if (totalInspectionsEl) {
        totalInspectionsEl.textContent = data.length.toLocaleString();
    }

    if (totalFaultTypesEl) {
        totalFaultTypesEl.textContent = String(faultTypes.length);
    }

    if (mostFrequentFaultEl) {
        const counts = new Map();
        data.forEach(record => {
            if (record && typeof record.Fault_Type === 'string') {
                counts.set(record.Fault_Type, (counts.get(record.Fault_Type) || 0) + 1);
            }
        });

        let topFault = '--';
        let maxCount = -1;
        counts.forEach((count, fault) => {
            if (count > maxCount) {
                maxCount = count;
                topFault = fault;
            }
        });

        mostFrequentFaultEl.textContent = topFault;
    }

    if (avgPlateThicknessEl) {
        let thicknessSum = 0;
        let thicknessCount = 0;

        data.forEach(record => {
            const val = record ? Number(record.Steel_Plate_Thickness) : NaN;
            if (Number.isFinite(val)) {
                thicknessSum += val;
                thicknessCount += 1;
            }
        });

        const avgThickness = thicknessCount > 0 ? (thicknessSum / thicknessCount).toFixed(1) : '--';
        avgPlateThicknessEl.textContent = thicknessCount > 0 ? `${avgThickness} mm` : '--';
    }

    if (datasetStatusTextEl) {
        datasetStatusTextEl.textContent = `${data.length.toLocaleString()} Records Loaded`;
    }

    if (infoActiveScopeEl) {
        infoActiveScopeEl.textContent = `${data.length} Samples / ${faultTypes.length} Classes`;
    }
}

/**
 * Renders the current page of records (or an empty-state row) into `#faultTableBody`.
 */
function renderTableRows(tableBodyEl, pageRecords) {
    if (!tableBodyEl) {
        return;
    }

    tableBodyEl.innerHTML = '';

    if (pageRecords.length === 0) {
        const emptyRow = document.createElement('tr');
        const emptyCell = document.createElement('td');
        emptyCell.colSpan = DISPLAY_FIELDS.length;

        const safeQuery = escapeHTML(state.searchQuery.trim());
        emptyCell.textContent = safeQuery
            ? `No inspection records found matching "${safeQuery}".`
            : 'No inspection records match the selected filter.';

        emptyRow.appendChild(emptyCell);
        tableBodyEl.appendChild(emptyRow);
        return;
    }

    const fragment = document.createDocumentFragment();

    pageRecords.forEach(record => {
        const tr = document.createElement('tr');

        DISPLAY_FIELDS.forEach(field => {
            const td = document.createElement('td');
            td.textContent = formatCellValue(record[field], field);
            tr.appendChild(td);
        });

        fragment.appendChild(tr);
    });

    tableBodyEl.appendChild(fragment);
}

/**
 * Updates the results summary counter text safely.
 */
function updateResultsCount(resultsCountEl, totalFiltered, startIndex, shownCount) {
    if (!resultsCountEl) {
        return;
    }

    const totalDataset = Array.isArray(data) ? data.length : 0;

    if (totalFiltered === 0) {
        resultsCountEl.textContent = `Showing 0 of ${totalDataset} records`;
        return;
    }

    const startDisplay = startIndex + 1;
    const endDisplay = startIndex + shownCount;

    resultsCountEl.textContent = totalFiltered < totalDataset
        ? `Showing ${startDisplay}–${endDisplay} of ${totalFiltered} matching records (${totalDataset} total)`
        : `Showing ${startDisplay}–${endDisplay} of ${totalFiltered} records`;
}

/**
 * Builds a compact list of page numbers (with ellipses when needed) for `#pageNumbers`.
 */
function renderPageNumbers(pageNumbersEl, totalPages, onPageSelect) {
    if (!pageNumbersEl) {
        return;
    }

    pageNumbersEl.innerHTML = '';
    if (totalPages <= 1) {
        return;
    }

    const pagesToRender = new Set([1, totalPages]);
    for (let p = state.currentPage - 1; p <= state.currentPage + 1; p += 1) {
        if (p >= 1 && p <= totalPages) {
            pagesToRender.add(p);
        }
    }

    const sortedPages = Array.from(pagesToRender).sort((a, b) => a - b);
    const fragment = document.createDocumentFragment();
    let previousPage = 0;

    sortedPages.forEach(pageNum => {
        if (previousPage && pageNum - previousPage > 1) {
            const ellipsis = document.createElement('span');
            ellipsis.textContent = '...';
            ellipsis.setAttribute('aria-hidden', 'true');
            fragment.appendChild(ellipsis);
        }

        const btn = document.createElement('button');
        btn.type = 'button';
        btn.textContent = String(pageNum);
        btn.setAttribute('aria-label', `Go to page ${pageNum}`);

        if (pageNum === state.currentPage) {
            btn.classList.add('active');
            btn.setAttribute('aria-current', 'page');
        }

        btn.addEventListener('click', () => {
            if (state.currentPage !== pageNum) {
                state.currentPage = pageNum;
                onPageSelect();
            }
        });

        fragment.appendChild(btn);
        previousPage = pageNum;
    });

    pageNumbersEl.appendChild(fragment);
}

/**
 * Updates pagination buttons, page indicator, and page number buttons.
 */
function updatePaginationControls(elements, totalFiltered, totalPages, onPageSelect) {
    const { prevPageBtn, nextPageBtn, pageInfoEl, pageNumbersEl } = elements;

    if (prevPageBtn) {
        prevPageBtn.disabled = totalFiltered === 0 || state.currentPage <= 1;
    }

    if (nextPageBtn) {
        nextPageBtn.disabled = totalFiltered === 0 || state.currentPage >= totalPages;
    }

    if (pageInfoEl) {
        pageInfoEl.textContent = totalFiltered === 0
            ? 'Page 0 of 0'
            : `Page ${state.currentPage} of ${totalPages}`;
    }

    renderPageNumbers(pageNumbersEl, totalPages, onPageSelect);
}

/**
 * Recomputes filtered records, clamps pagination bounds, and updates the DOM.
 */
function updateTableView(elements) {
    const filteredRecords = getFilteredRecords();
    const totalFiltered = filteredRecords.length;
    const totalPages = Math.max(1, Math.ceil(totalFiltered / RECORDS_PER_PAGE));

    if (state.currentPage > totalPages) {
        state.currentPage = totalPages;
    }
    if (state.currentPage < 1) {
        state.currentPage = 1;
    }

    const startIndex = (state.currentPage - 1) * RECORDS_PER_PAGE;
    const pageRecords = filteredRecords.slice(startIndex, startIndex + RECORDS_PER_PAGE);

    renderTableRows(elements.tableBodyEl, pageRecords);
    updateResultsCount(elements.resultsCountEl, totalFiltered, startIndex, pageRecords.length);
    updatePaginationControls(elements, totalFiltered, totalPages, () => updateTableView(elements));
}

/**
 * Initializes table filtering, search, pagination, and metrics once on load.
 */
function initializeTable() {
    if (isTableInitialized) {
        return;
    }

    const elements = {
        searchInputEl: document.getElementById('searchInput'),
        faultFilterEl: document.getElementById('faultFilter'),
        tableBodyEl: document.getElementById('faultTableBody'),
        resultsCountEl: document.getElementById('resultsCount'),
        prevPageBtn: document.getElementById('prevPageBtn'),
        nextPageBtn: document.getElementById('nextPageBtn'),
        pageInfoEl: document.getElementById('pageInfo'),
        pageNumbersEl: document.getElementById('pageNumbers')
    };

    if (!elements.tableBodyEl) {
        return;
    }

    isTableInitialized = true;

    populateFaultFilter(elements.faultFilterEl);
    populateDashboardMetrics();

    if (elements.searchInputEl) {
        elements.searchInputEl.addEventListener('input', event => {
            state.searchQuery = event.target.value;
            state.currentPage = 1;
            updateTableView(elements);
        });
    }

    if (elements.faultFilterEl) {
        elements.faultFilterEl.addEventListener('change', event => {
            state.selectedFault = event.target.value;
            state.currentPage = 1;
            updateTableView(elements);
        });
    }

    if (elements.prevPageBtn) {
        elements.prevPageBtn.addEventListener('click', () => {
            if (state.currentPage > 1) {
                state.currentPage -= 1;
                updateTableView(elements);
            }
        });
    }

    if (elements.nextPageBtn) {
        elements.nextPageBtn.addEventListener('click', () => {
            const totalFiltered = getFilteredRecords().length;
            const totalPages = Math.max(1, Math.ceil(totalFiltered / RECORDS_PER_PAGE));
            if (state.currentPage < totalPages) {
                state.currentPage += 1;
                updateTableView(elements);
            }
        });
    }

    updateTableView(elements);
}

if (document.readyState === 'loading') {
    document.addEventListener('DOMContentLoaded', initializeTable, { once: true });
} else {
    initializeTable();
}