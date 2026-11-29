
document.addEventListener('DOMContentLoaded', function () {

    // Get dataset
    const data = window.data;

    // Check if dataset is available
    if (!Array.isArray(data) || data.length === 0) {
        console.error('Dataset is missing or empty.');

        const tableBody = document.getElementById('tableBody');

        if (tableBody) {
            tableBody.innerHTML = `
                <tr>
                    <td colspan="5" class="no-data">
                        Dataset could not be loaded.
                    </td>
                </tr>
            `;
        }

        return;
    }

    // Get HTML elements
    const tableBody = document.getElementById('tableBody');
    const searchInput = document.getElementById('searchInput');
    const faultFilter = document.getElementById('faultFilter');

    // Check if required HTML elements exist
    if (!tableBody || !searchInput || !faultFilter) {
        console.error('One or more table elements were not found.');
        return;
    }

    // Render table rows
    function renderTable(rows) {

        // Clear previous rows
        tableBody.innerHTML = '';

        // Show message if no results are found
        if (rows.length === 0) {
            const tr = document.createElement('tr');
            const td = document.createElement('td');

            td.colSpan = 5;
            td.className = 'no-data';
            td.textContent = 'No matching records found.';

            tr.appendChild(td);
            tableBody.appendChild(tr);

            return;
        }

        // Create a row for each record
        rows.forEach(function (item) {

            const tr = document.createElement('tr');

            // Create table cells
            const values = [
                item._rowNumber,
                item.Fault_Type,
                item.Pixels_Areas,
                item.Sum_of_Luminosity,
                item.Steel_Plate_Thickness
            ];

            values.forEach(function (value) {

                const td = document.createElement('td');

                td.textContent =
                    value !== undefined && value !== null
                        ? value
                        : '-';

                tr.appendChild(td);
            });

            tableBody.appendChild(tr);
        });
    }

    // Search and filter dataset
    function filterData() {

        const searchTerm = searchInput.value
            .trim()
            .toLowerCase();

        const selectedFault = faultFilter.value;

        const filteredData = data
            .map(function (item, index) {
                return {
                    ...item,
                    _rowNumber: index + 1
                };
            })
            .filter(function (item) {

                // Filter by fault type
                const matchesFault =
                    selectedFault === 'all' ||
                    item.Fault_Type === selectedFault;

                // Search across all fields in the record
                const matchesSearch =
                    Object.entries(item)
                        .filter(([key]) => key !== '_rowNumber')
                        .some(([key, value]) =>
                            String(value)
                                .toLowerCase()
                                .includes(searchTerm)
                        );

                return matchesFault && matchesSearch;
            });

        renderTable(filteredData);
    }

    // Listen for search input
    searchInput.addEventListener('input', filterData);

    // Listen for fault type selection
    faultFilter.addEventListener('change', filterData);

    // Display all records when page loads
    filterData();

});
