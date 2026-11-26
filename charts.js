// Utility function to aggregate fault frequencies
function getFaultTypeCounts(dataset) {
    const counts = {};
    dataset.forEach(item => {
        const type = item.Fault_Type || 'Unknown';
        counts[type] = (counts[type] || 0) + 1;
    });
    return counts;
}

// Utility function to aggregate average Pixels_Areas per Fault_Type
function getAvgAreaByFaultType(dataset) {
    const totals = {};
    const counts = {};
    
    dataset.forEach(item => {
        const type = item.Fault_Type || 'Unknown';
        totals[type] = (totals[type] || 0) + (item.Pixels_Areas || 0);
        counts[type] = (counts[type] || 0) + 1;
    });

    const averages = {};
    Object.keys(totals).forEach(type => {
        averages[type] = Math.round(totals[type] / counts[type]);
    });
    return averages;
}

// Utility function to aggregate defect count by Steel_Plate_Thickness
function getThicknessCounts(dataset) {
    const counts = {};
    dataset.forEach(item => {
        const thickness = item.Steel_Plate_Thickness || 'Unknown';
        counts[thickness] = (counts[thickness] || 0) + 1;
    });
    return counts;
}

// Initialize all charts using Chart.js once DOM is loaded
document.addEventListener('DOMContentLoaded', () => {
    if (typeof Chart === 'undefined' || typeof data === 'undefined') {
        console.error('Chart.js or dataset is missing.');
        return;
    }

    // Colors Palette for Visual Appeal
    const colors = ['#3b82f6', '#ef4444', '#10b981', '#f59e0b', '#8b5cf6', '#ec4899', '#06b6d4'];

    // 1. Bar Chart: Number of defects by fault category (Fault_Type)
    const faultCounts = getFaultTypeCounts(data);
    new Chart(document.getElementById('faultTypeChart'), {
        type: 'bar',
        data: {
            labels: Object.keys(faultCounts),
            datasets: [{
                label: 'Defect Frequency',
                data: Object.values(faultCounts),
                backgroundColor: colors,
                borderWidth: 1
            }]
        },
        options: {
            responsive: true,
            maintainAspectRatio: false,
            plugins: { legend: { display: false } }
        }
    });

    // 2. Bar Chart: Distribution of average defect areas across fault categories
    const avgAreas = getAvgAreaByFaultType(data);
    new Chart(document.getElementById('areaDistributionChart'), {
        type: 'bar',
        data: {
            labels: Object.keys(avgAreas),
            datasets: [{
                label: 'Avg Pixels Area',
                data: Object.values(avgAreas),
                backgroundColor: '#10b981',
                borderRadius: 4
            }]
        },
        options: {
            responsive: true,
            maintainAspectRatio: false,
            plugins: { legend: { display: false } }
        }
    });

    // 3. Scatter Chart: Relationship between defect area (Pixels_Areas) and total luminosity (Sum_of_Luminosity)
    const scatterData = data.map(item => ({
        x: item.Pixels_Areas,
        y: item.Sum_of_Luminosity
    }));

    new Chart(document.getElementById('areaLuminosityChart'), {
        type: 'scatter',
        data: {
            datasets: [{
                label: 'Area vs Luminosity',
                data: scatterData,
                backgroundColor: '#8b5cf6'
            }]
        },
        options: {
            responsive: true,
            maintainAspectRatio: false,
            scales: {
                x: { title: { display: true, text: 'Pixels Area' } },
                y: { title: { display: true, text: 'Sum of Luminosity' } }
            }
        }
    });

    // 4. Bar Chart: Defect frequency by steel plate thickness (Steel_Plate_Thickness)
    const thicknessCounts = getThicknessCounts(data);
    new Chart(document.getElementById('thicknessChart'), {
        type: 'bar',
        data: {
            labels: Object.keys(thicknessCounts),
            datasets: [{
                label: 'Defect Count',
                data: Object.values(thicknessCounts),
                backgroundColor: '#f59e0b',
                borderRadius: 4
            }]
        },
        options: {
            responsive: true,
            maintainAspectRatio: false,
            scales: {
                x: { title: { display: true, text: 'Plate Thickness (mm)' } }
            },
            plugins: { legend: { display: false } }
        }
    });
});
