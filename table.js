// Function to build and render the HTML table from data array
function renderTable(dataset) {
    const tableContainer = document.getElementById('tableContainer');

    // If dataset is empty or undefined
    if (!dataset || dataset.length === 0) {
        tableContainer.innerHTML = '<p class="no-results">No matching records found.</p>';
        return;
    }

    // Extract table column headers dynamically from the first object keys
    const headers = Object.keys(dataset[0]);

    // Construct table HTML string
    let tableHTML = '<table>';
    
    // Build table header
    tableHTML += '<thead><tr>';
    headers.forEach(header => {
        tableHTML += `<th>${header}</th>`;
    });
    tableHTML += '</tr></thead>';

    // Build table rows
    tableHTML += '<tbody>';
    dataset.forEach(row => {
        tableHTML += '<tr>';
        headers.forEach(header => {
            tableHTML += `<td>${row[header]}</td>`;
        });
        tableHTML += '</tr>';
    });
    tableHTML += '</tbody></table>';

    // Insert constructed HTML into table container
    tableContainer.innerHTML = tableHTML;
}

// Function to filter dataset live based on user input
function filterTable() {
    const searchInput = document.getElementById('searchBox').value.toLowerCase();
    
    // Filter data array where any column value contains the search query
    const filteredData = data.filter(item => {
        return Object.values(item).some(val => 
            String(val).toLowerCase().includes(searchInput)
        );
    });

    // Re-render table with filtered data
    renderTable(filteredData);
}

// Event listener initialization on DOM Content Loaded
document.addEventListener('DOMContentLoaded', () => {
    // Initial rendering of full dataset
    renderTable(data);

    // Attach keyup event listener to search input
    const searchBox = document.getElementById('searchBox');
    searchBox.addEventListener('keyup', filterTable);
});
