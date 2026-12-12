import { data, faultTypes } from './data.js';

/**
 * Distinct, balanced color swatches for the 7 fault type categories.
 */
const CATEGORY_COLORS = [
    { fill: 'rgba(201, 162, 77, 0.90)', border: '#8F6D24' },  // Gold
    { fill: 'rgba(71, 98, 130, 0.90)', border: '#273D57' },   // Steel Blue
    { fill: 'rgba(184, 107, 61, 0.90)', border: '#7D411E' },  // Copper
    { fill: 'rgba(109, 84, 158, 0.90)', border: '#46336E' },  // Deep Violet
    { fill: 'rgba(128, 141, 156, 0.92)', border: '#4A5563' }, // Brushed Pewter
    { fill: 'rgba(212, 148, 58, 0.90)', border: '#8E5C16' },  // Warm Amber
    { fill: 'rgba(56, 124, 128, 0.90)', border: '#215457' }   // Industrial Teal
];

const TEXT_COLORS = {
    black: '#111827',
    darkSlate: '#1F2937',
    gridLine: 'rgba(31, 41, 55, 0.14)',
    axisLine: 'rgba(31, 41, 55, 0.35)'
};

const chartInstances = new Map();
let initialized = false;

/**
 * Chart.js plugin that renders a subtle, light metallic silver inner background
 * behind the chart plotting area, axes, and labels so black text stands out clearly.
 */
const metallicSilverBackgroundPlugin = {
    id: 'metallicSilverBackground',
    beforeDraw(chart) {
        const { ctx, width, height } = chart;
        if (!ctx || !width || !height) {
            return;
        }

        const radius = 8;
        const silverGradient = ctx.createLinearGradient(0, 0, width, height);
        silverGradient.addColorStop(0, '#EAEEF3');
        silverGradient.addColorStop(0.5, '#DCE2EA');
        silverGradient.addColorStop(1, '#E5EAF0');

        ctx.save();
        ctx.beginPath();
        if (typeof ctx.roundRect === 'function') {
            ctx.roundRect(0, 0, width, height, radius);
        } else {
            ctx.rect(0, 0, width, height);
        }
        ctx.fillStyle = silverGradient;
        ctx.fill();

        ctx.lineWidth = 1;
        ctx.strokeStyle = 'rgba(148, 163, 184, 0.45)';
        ctx.stroke();
        ctx.restore();
    }
};

/**
 * Safely converts a field value into a finite number, or returns null if invalid.
 */
function parseFiniteNumber(value) {
    if (value === null || value === undefined || value === '') {
        return null;
    }
    const num = Number(value);
    return Number.isFinite(num) ? num : null;
}

/**
 * Counts the number of records per fault type in `faultTypes` order.
 */
function getFaultCounts(records, categories) {
    const counts = new Map(categories.map(type => [type, 0]));

    records.forEach(record => {
        if (!record || typeof record.Fault_Type !== 'string') {
            return;
        }
        if (counts.has(record.Fault_Type)) {
            counts.set(record.Fault_Type, counts.get(record.Fault_Type) + 1);
        }
    });

    return categories.map(type => counts.get(type) || 0);
}

/**
 * Calculates the mean of a numeric dataset field grouped by `Fault_Type`.
 */
function getAverageByFaultType(records, categories, fieldName, decimals = 2) {
    const buckets = new Map(categories.map(type => [type, { sum: 0, count: 0 }]));

    records.forEach(record => {
        if (!record || typeof record.Fault_Type !== 'string') {
            return;
        }
        const bucket = buckets.get(record.Fault_Type);
        if (!bucket) {
            return;
        }
        const value = parseFiniteNumber(record[fieldName]);
        if (value !== null) {
            bucket.sum += value;
            bucket.count += 1;
        }
    });

    return categories.map(type => {
        const { sum, count } = buckets.get(type);
        if (count === 0) {
            return 0;
        }
        return Number((sum / count).toFixed(decimals));
    });
}

/**
 * Maps fill and border colors across categories with an optional palette offset.
 */
function buildCategoryColors(count, offset = 0) {
    const fills = [];
    const borders = [];

    for (let i = 0; i < count; i += 1) {
        const color = CATEGORY_COLORS[(i + offset) % CATEGORY_COLORS.length];
        fills.push(color.fill);
        borders.push(color.border);
    }

    return { fills, borders };
}

/**
 * Shared tooltip styling for crisp readability over all charts.
 */
function buildTooltipConfig(labelFormatter) {
    return {
        backgroundColor: '#111827',
        titleColor: '#D6AD60',
        bodyColor: '#F3F4F6',
        borderColor: '#C9A24D',
        borderWidth: 1,
        padding: 11,
        cornerRadius: 8,
        displayColors: true,
        callbacks: labelFormatter ? { label: labelFormatter } : undefined
    };
}

/**
 * Shared Cartesian scale styling with black/dark-slate labels and subtle gridlines.
 */
function buildCartesianScales(yAxisTitle, formatTicks = false) {
    return {
        x: {
            grid: {
                display: false
            },
            border: {
                color: TEXT_COLORS.axisLine
            },
            ticks: {
                color: TEXT_COLORS.black,
                font: {
                    size: 11,
                    weight: '600'
                },
                maxRotation: 25,
                autoSkip: false
            }
        },
        y: {
            beginAtZero: true,
            grid: {
                color: TEXT_COLORS.gridLine
            },
            border: {
                color: TEXT_COLORS.axisLine
            },
            title: {
                display: Boolean(yAxisTitle),
                text: yAxisTitle,
                color: TEXT_COLORS.black,
                font: {
                    size: 12,
                    weight: '600'
                }
            },
            ticks: {
                color: TEXT_COLORS.darkSlate,
                font: {
                    size: 11,
                    weight: '500'
                },
                callback: formatTicks ? value => Number(value).toLocaleString() : undefined
            }
        }
    };
}

/**
 * Safely creates a Chart.js instance on a canvas, replacing any prior instance.
 */
function renderChart(canvasId, config) {
    const canvas = document.getElementById(canvasId);
    if (!canvas) {
        return null;
    }

    const existingChart = typeof Chart.getChart === 'function' ? Chart.getChart(canvas) : null;
    if (existingChart) {
        existingChart.destroy();
    }
    if (chartInstances.has(canvasId)) {
        chartInstances.get(canvasId).destroy();
        chartInstances.delete(canvasId);
    }

    const instance = new Chart(canvas, {
        ...config,
        plugins: [metallicSilverBackgroundPlugin, ...(config.plugins || [])]
    });

    chartInstances.set(canvasId, instance);
    return instance;
}

/**
 * Initializes all four dashboard charts using the imported dataset.
 */
function initCharts() {
    if (initialized) {
        return;
    }
    if (typeof Chart === 'undefined' || !Array.isArray(data) || !Array.isArray(faultTypes)) {
        return;
    }

    initialized = true;

    const labels = [...faultTypes];
    Chart.defaults.font.family = "-apple-system, BlinkMacSystemFont, 'Segoe UI', Roboto, 'Helvetica Neue', Arial, sans-serif";
    Chart.defaults.color = TEXT_COLORS.black;

    // 1. faultDistributionChart — Pie chart (Record counts per fault type)
    const faultCounts = getFaultCounts(data, labels);
    const totalRecords = faultCounts.reduce((acc, count) => acc + count, 0);
    const pieColors = buildCategoryColors(labels.length, 0);

    renderChart('faultDistributionChart', {
        type: 'pie',
        data: {
            labels,
            datasets: [{
                label: 'Defect Count',
                data: faultCounts,
                backgroundColor: pieColors.fills,
                borderColor: '#EAEEF3',
                borderWidth: 2,
                hoverOffset: 8
            }]
        },
        options: {
            responsive: true,
            maintainAspectRatio: false,
            layout: {
                padding: 10
            },
            plugins: {
                legend: {
                    position: 'right',
                    labels: {
                        color: TEXT_COLORS.black,
                        boxWidth: 12,
                        boxHeight: 12,
                        padding: 12,
                        font: {
                            size: 11,
                            weight: '600'
                        },
                        generateLabels(chart) {
                            const baseLabels = Chart.overrides.pie.plugins.legend.labels.generateLabels(chart);
                            const counts = chart.data.datasets[0].data || [];
                            return baseLabels.map((item, idx) => ({
                                ...item,
                                text: `${labels[idx]}: ${counts[idx] ?? 0}`
                            }));
                        }
                    }
                },
                tooltip: buildTooltipConfig(ctx => {
                    const count = ctx.parsed || 0;
                    const percentage = totalRecords > 0 ? ((count / totalRecords) * 100).toFixed(1) : '0.0';
                    return ` ${ctx.label}: ${count} records (${percentage}%)`;
                })
            }
        }
    });

    // 2. thicknessChart — Bar chart (Average Steel_Plate_Thickness per fault type)
    const avgThickness = getAverageByFaultType(data, labels, 'Steel_Plate_Thickness', 2);
    const thicknessColors = buildCategoryColors(labels.length, 1);

    renderChart('thicknessChart', {
        type: 'bar',
        data: {
            labels,
            datasets: [{
                label: 'Avg Steel Plate Thickness (mm)',
                data: avgThickness,
                backgroundColor: thicknessColors.fills,
                borderColor: thicknessColors.borders,
                borderWidth: 1.5,
                borderRadius: 6,
                maxBarThickness: 42
            }]
        },
        options: {
            responsive: true,
            maintainAspectRatio: false,
            layout: {
                padding: { top: 12, right: 14, bottom: 6, left: 8 }
            },
            scales: buildCartesianScales('Average Thickness (mm)', false),
            plugins: {
                legend: {
                    display: false
                },
                tooltip: buildTooltipConfig(ctx => ` Avg Thickness: ${ctx.parsed.y.toLocaleString()} mm`)
            }
        }
    });

    // 3. luminosityChart — Bar chart (Average Sum_of_Luminosity per fault type)
    const avgLuminosity = getAverageByFaultType(data, labels, 'Sum_of_Luminosity', 0);
    const luminosityColors = buildCategoryColors(labels.length, 2);

    renderChart('luminosityChart', {
        type: 'bar',
        data: {
            labels,
            datasets: [{
                label: 'Avg Sum of Luminosity',
                data: avgLuminosity,
                backgroundColor: luminosityColors.fills,
                borderColor: luminosityColors.borders,
                borderWidth: 1.5,
                borderRadius: 6,
                maxBarThickness: 42
            }]
        },
        options: {
            responsive: true,
            maintainAspectRatio: false,
            layout: {
                padding: { top: 12, right: 14, bottom: 6, left: 8 }
            },
            scales: buildCartesianScales('Avg Sum of Luminosity', true),
            plugins: {
                legend: {
                    display: false
                },
                tooltip: buildTooltipConfig(ctx => ` Avg Luminosity: ${ctx.parsed.y.toLocaleString()}`)
            }
        }
    });

    // 4. faultAreaChart — Line chart (Average Pixels_Areas per fault type)
    const avgFaultAreas = getAverageByFaultType(data, labels, 'Pixels_Areas', 2);

    renderChart('faultAreaChart', {
        type: 'line',
        data: {
            labels,
            datasets: [{
                label: 'Avg Defect Area (Pixels)',
                data: avgFaultAreas,
                borderColor: '#5B4694',
                backgroundColor: 'rgba(91, 70, 148, 0.16)',
                borderWidth: 2.5,
                fill: true,
                tension: 0.32,
                pointBackgroundColor: '#C9A24D',
                pointBorderColor: '#111827',
                pointBorderWidth: 2,
                pointRadius: 5,
                pointHoverRadius: 7
            }]
        },
        options: {
            responsive: true,
            maintainAspectRatio: false,
            layout: {
                padding: { top: 10, right: 14, bottom: 6, left: 8 }
            },
            scales: buildCartesianScales('Average Area (Pixels)', true),
            plugins: {
                legend: {
                    display: true,
                    position: 'top',
                    align: 'end',
                    labels: {
                        color: TEXT_COLORS.black,
                        boxWidth: 12,
                        font: {
                            size: 11,
                            weight: '600'
                        }
                    }
                },
                tooltip: buildTooltipConfig(ctx => ` Avg Area: ${ctx.parsed.y.toLocaleString()} px`)
            }
        }
    });
}

if (document.readyState === 'loading') {
    document.addEventListener('DOMContentLoaded', initCharts, { once: true });
} else {
    initCharts();
}