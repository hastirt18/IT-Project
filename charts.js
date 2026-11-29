
// Wait until the HTML document is fully loaded
document.addEventListener('DOMContentLoaded', function () {

    // Check if Chart.js is loaded
    if (typeof Chart === 'undefined') {
        console.error('Chart.js library is missing.');
        return;
    }

    // Check if the dataset is available
    if (!Array.isArray(window.data) || window.data.length === 0) {
        console.error('Dataset is missing or empty.');
        return;
    }

    // Get dataset from data.js
    const data = window.data;

    // 1. Count the number of defects for each fault type
    function countFaultTypes(data) {
        const counts = {};

        data.forEach(item => {
            const fault = item.Fault_Type;
            counts[fault] = (counts[fault] || 0) + 1;
        });

        return counts;
    }

    // 2. Calculate average Pixels_Areas for each fault type
    function averageAreaByFault(data) {
        const sums = {};
        const counts = {};

        data.forEach(item => {
            const fault = item.Fault_Type;
            const area = Number(item.Pixels_Areas);

            if (!Number.isFinite(area)) return;

            sums[fault] = (sums[fault] || 0) + area;
            counts[fault] = (counts[fault] || 0) + 1;
        });

        const averages = {};

        Object.keys(sums).forEach(fault => {
            averages[fault] = sums[fault] / counts[fault];
        });

        return averages;
    }

    // 3. Count observations by steel thickness
    function countByThickness(data) {
        const counts = {};

        data.forEach(item => {
            const thickness = item.Steel_Plate_Thickness;

            if (thickness !== undefined && thickness !== null) {
                counts[thickness] = (counts[thickness] || 0) + 1;
            }
        });

        return counts;
    }

    // Prepare chart data
    const faultCounts = countFaultTypes(data);
    const areaAverages = averageAreaByFault(data);
    const thicknessCounts = countByThickness(data);

    // Get canvas elements
    const faultTypeCanvas = document.getElementById('faultTypeChart');
    const areaDistributionCanvas = document.getElementById('areaDistributionChart');
    const areaLuminosityCanvas = document.getElementById('areaLuminosityChart');
    const thicknessCanvas = document.getElementById('thicknessChart');

    // 4. Chart: Number of defects by fault type
    if (faultTypeCanvas) {
        new Chart(faultTypeCanvas, {
            type: 'bar',
            data: {
                labels: Object.keys(faultCounts),
                datasets: [{
                    label: 'Number of Defects',
                    data: Object.values(faultCounts),
                    backgroundColor: 'rgba(54, 162, 235, 0.6)',
                    borderColor: 'rgba(54, 162, 235, 1)',
                    borderWidth: 1
                }]
            },
            options: {
                responsive: true,
                maintainAspectRatio: false,
                scales: {
                    y: {
                        beginAtZero: true,
                        title: {
                            display: true,
                            text: 'Number of Defects'
                        }
                    },
                    x: {
                        title: {
                            display: true,
                            text: 'Fault Type'
                        }
                    }
                }
            }
        });
    } else {
        console.error('Canvas faultTypeChart was not found.');
    }

    // 5. Chart: Average defect area by fault type
    if (areaDistributionCanvas) {
        new Chart(areaDistributionCanvas, {
            type: 'bar',
            data: {
                labels: Object.keys(areaAverages),
                datasets: [{
                    label: 'Average Pixels Area',
                    data: Object.values(areaAverages),
                    backgroundColor: 'rgba(255, 159, 64, 0.6)',
                    borderColor: 'rgba(255, 159, 64, 1)',
                    borderWidth: 1
                }]
            },
            options: {
                responsive: true,
                maintainAspectRatio: false,
                scales: {
                    y: {
                        beginAtZero: true,
                        title: {
                            display: true,
                            text: 'Average Pixels Area'
                        }
                    }
                }
            }
        });
    } else {
        console.error('Canvas areaDistributionChart was not found.');
    }

    // 6. Chart: Relationship between defect area and luminosity
    if (areaLuminosityCanvas) {
        new Chart(areaLuminosityCanvas, {
            type: 'scatter',
            data: {
                datasets: [{
                    label: 'Defect Area vs Luminosity',
                    data: data.map(item => ({
                        x: Number(item.Pixels_Areas),
                        y: Number(item.Sum_of_Luminosity)
                    })).filter(point =>
                        Number.isFinite(point.x) &&
                        Number.isFinite(point.y)
                    ),
                    backgroundColor: 'rgba(153, 102, 255, 0.6)'
                }]
            },
            options: {
                responsive: true,
                maintainAspectRatio: false,
                scales: {
                    x: {
                        type: 'linear',
                        position: 'bottom',
                        title: {
                            display: true,
                            text: 'Pixels Area'
                        }
                    },
                    y: {
                        title: {
                            display: true,
                            text: 'Sum of Luminosity'
                        }
                    }
                }
            }
        });
    } else {
        console.error('Canvas areaLuminosityChart was not found.');
    }

    // 7. Chart: Number of observations by thickness
    if (thicknessCanvas) {
        new Chart(thicknessCanvas, {
            type: 'bar',
            data: {
                labels: Object.keys(thicknessCounts),
                datasets: [{
                    label: 'Number of Observations',
                    data: Object.values(thicknessCounts),
                    backgroundColor: 'rgba(75, 192, 192, 0.6)',
                    borderColor: 'rgba(75, 192, 192, 1)',
                    borderWidth: 1
                }]
            },
            options: {
                responsive: true,
                maintainAspectRatio: false,
                scales: {
                    y: {
                        beginAtZero: true,
                        title: {
                            display: true,
                            text: 'Number of Observations'
                        }
                    },
                    x: {
                        title: {
                            display: true,
                            text: 'Thickness'
                        }
                    }
                }
            }
        });
    } else {
        console.error('Canvas thicknessChart was not found.');
    }

});
