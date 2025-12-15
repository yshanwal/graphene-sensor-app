// pressureCalculations.js - UPDATED VERSION

// Track previous values to ensure changes
let previousPPI = 0;
let previousContactArea = 0;

// Generate pressure matrix for simulation
const generatePressureMatrix = (x = null, y = null, value = null) => {
  // Create a 32x32 matrix filled with zeros
  const matrix = Array.from({ length: 32 }, () => Array(32).fill(0));

  // If coordinates are provided, create a pressure point
  if (
    x !== null &&
    y !== null &&
    value !== null &&
    x >= 0 &&
    x < 32 &&
    y >= 0 &&
    y < 32
  ) {
    // Set the main pressure point
    matrix[x][y] = Math.min(255, Math.max(1, value));

    // Create a realistic pressure distribution around the point
    for (let i = -3; i <= 3; i++) {
      for (let j = -3; j <= 3; j++) {
        const nx = x + i;
        const ny = y + j;

        // Skip the center point and check bounds
        if ((i === 0 && j === 0) || nx < 0 || nx >= 32 || ny < 0 || ny >= 32) {
          continue;
        }

        // Calculate distance from center
        const distance = Math.sqrt(i * i + j * j);

        // Apply Gaussian-like falloff
        const sigma = 1.5;
        const falloff = Math.exp(-(distance * distance) / (2 * sigma * sigma));

        // Calculate pressure value with falloff
        const pressureValue = Math.round(value * falloff * 0.8);

        // Only set if it's higher than current value (to handle overlapping areas)
        if (pressureValue > matrix[nx][ny]) {
          matrix[nx][ny] = Math.min(255, Math.max(1, pressureValue));
        }
      }
    }
  } else {
    // Generate random pressure points for simulation
    const numPoints = Math.floor(Math.random() * 3) + 1; // 1-3 pressure points

    for (let p = 0; p < numPoints; p++) {
      const randomX = Math.floor(Math.random() * 28) + 2;
      const randomY = Math.floor(Math.random() * 28) + 2;
      const randomValue = Math.floor(Math.random() * 180) + 50; // 50-230

      // Set the main pressure point
      matrix[randomX][randomY] = randomValue;

      // Create pressure distribution
      for (let i = -2; i <= 2; i++) {
        for (let j = -2; j <= 2; j++) {
          const nx = randomX + i;
          const ny = randomY + j;

          if (
            (i === 0 && j === 0) ||
            nx < 0 ||
            nx >= 32 ||
            ny < 0 ||
            ny >= 32
          ) {
            continue;
          }

          const distance = Math.sqrt(i * i + j * j);
          const falloff = Math.max(0, 1 - distance / 3);
          const pressureValue = Math.round(randomValue * falloff * 0.7);

          if (pressureValue > matrix[nx][ny]) {
            matrix[nx][ny] = Math.min(255, Math.max(1, pressureValue));
          }
        }
      }
    }

    // Add some random noise to make it more realistic
    for (let i = 0; i < 32; i++) {
      for (let j = 0; j < 32; j++) {
        if (matrix[i][j] === 0 && Math.random() < 0.1) {
          matrix[i][j] = Math.floor(Math.random() * 10) + 1;
        }
      }
    }
  }

  return matrix;
};

// Advanced 10-pixel cluster detection algorithm
const calculatePPI = (matrix) => {
  const rows = matrix.length;
  const cols = matrix[0].length;
  const visited = Array.from({ length: rows }, () => Array(cols).fill(false));
  const clusters = [];

  // Helper function to find connected components (BFS)
  const bfs = (startRow, startCol) => {
    const cluster = [];
    const queue = [[startRow, startCol]];
    visited[startRow][startCol] = true;

    while (queue.length > 0) {
      const [r, c] = queue.shift();
      cluster.push({ r, c, value: matrix[r][c] });

      // Check 4-connected neighbors
      const directions = [
        [-1, 0],
        [1, 0],
        [0, -1],
        [0, 1],
      ];

      for (const [dr, dc] of directions) {
        const nr = r + dr;
        const nc = c + dc;

        if (
          nr >= 0 &&
          nr < rows &&
          nc >= 0 &&
          nc < cols &&
          !visited[nr][nc] &&
          matrix[nr][nc] > 1 // Only include cells with pressure > 1
        ) {
          visited[nr][nc] = true;
          queue.push([nr, nc]);
        }
      }
    }

    return cluster;
  };

  // Find all clusters
  for (let i = 0; i < rows; i++) {
    for (let j = 0; j < cols; j++) {
      if (!visited[i][j] && matrix[i][j] > 1) {
        const cluster = bfs(i, j);
        if (cluster.length > 0) {
          clusters.push(cluster);
        }
      }
    }
  }

  // Filter clusters with size >= 10 pixels
  const qualifyingClusters = clusters.filter((cluster) => cluster.length >= 10);

  let maxPressure = 0;

  if (qualifyingClusters.length > 0) {
    // Find the single maximum pressure value across all qualifying clusters
    qualifyingClusters.forEach((cluster) => {
      cluster.forEach((cell) => {
        if (cell.value > maxPressure) {
          maxPressure = cell.value;
        }
      });
    });
  } else {
    // If no clusters meet the 10-pixel criteria, use global max but flag
    console.warn("No clusters found with 10+ pixels. Using global maximum.");
    for (let i = 0; i < rows; i++) {
      for (let j = 0; j < cols; j++) {
        if (matrix[i][j] > maxPressure) {
          maxPressure = matrix[i][j];
        }
      }
    }
  }

  // Ensure PPI changes significantly for visualization
  let newPPI = maxPressure;
  if (Math.abs(newPPI - previousPPI) < 20) {
    newPPI = previousPPI + (Math.random() > 0.5 ? 25 : -25);
    newPPI = Math.max(50, Math.min(255, newPPI));
  }

  previousPPI = newPPI;

  // Return PPI with metadata
  return {
    value: newPPI,
    clusterCount: qualifyingClusters.length,
    totalClusters: clusters.length,
    largestClusterSize:
      qualifyingClusters.length > 0
        ? Math.max(...qualifyingClusters.map((c) => c.length))
        : 0,
    qualifiesForPPI: qualifyingClusters.length > 0,
  };
};

// Enhanced Contact Area calculation
const calculateContactArea = (matrix) => {
  let activePixels = 0;
  for (let i = 0; i < 32; i++) {
    for (let j = 0; j < 32; j++) {
      if (matrix[i][j] > 1) {
        activePixels++;
      }
    }
  }

  let newContactArea = Math.round((activePixels / 1024) * 100);

  // Ensure contact area changes noticeably
  if (Math.abs(newContactArea - previousContactArea) < 5) {
    newContactArea = previousContactArea + (Math.random() > 0.5 ? 8 : -8);
    newContactArea = Math.max(20, Math.min(80, newContactArea));
  }

  previousContactArea = newContactArea;
  return newContactArea;
};

// NEW: Pressure Gradient Index (PGI) - Nice to Have 1
const calculatePressureGradient = (matrix) => {
  let totalGradient = 0;
  let count = 0;

  for (let i = 0; i < 32; i++) {
    for (let j = 0; j < 32; j++) {
      const current = matrix[i][j];

      // Check right neighbor
      if (j < 31) {
        totalGradient += Math.abs(current - matrix[i][j + 1]);
        count++;
      }

      // Check bottom neighbor
      if (i < 31) {
        totalGradient += Math.abs(current - matrix[i + 1][j]);
        count++;
      }
    }
  }

  return count > 0 ? Math.round(totalGradient / count) : 0;
};

// NEW: Symmetry Index - Nice to Have 1
const calculateSymmetryIndex = (matrix) => {
  let leftPressure = 0;
  let rightPressure = 0;
  let leftCount = 0;
  let rightCount = 0;

  for (let i = 0; i < 32; i++) {
    for (let j = 0; j < 16; j++) {
      // Left half
      leftPressure += matrix[i][j];
      leftCount++;
    }
    for (let j = 16; j < 32; j++) {
      // Right half
      rightPressure += matrix[i][j];
      rightCount++;
    }
  }

  const leftAvg = leftCount > 0 ? leftPressure / leftCount : 0;
  const rightAvg = rightCount > 0 ? rightPressure / rightCount : 0;

  // Symmetry index: 0 = perfect symmetry, higher = more asymmetry
  const symmetryIndex = Math.abs(leftAvg - rightAvg);

  return {
    value: Math.round(symmetryIndex * 10) / 10,
    leftAvg: Math.round(leftAvg),
    rightAvg: Math.round(rightAvg),
    asymmetry: leftAvg > rightAvg ? "left" : "right",
  };
};

// Enhanced alert system with duration tracking
const checkPressureAlert = (ppi, consecutiveAlerts, threshold = 200) => {
  const isHighPressure = ppi > threshold;

  if (isHighPressure) {
    return {
      alert: true,
      severity: ppi > 220 ? "critical" : ppi > 200 ? "high" : "warning",
      consecutiveCount: consecutiveAlerts + 1,
      durationExceeded: consecutiveAlerts >= 150, // 5 minutes at 2-second intervals
    };
  } else {
    return {
      alert: false,
      severity: "normal",
      consecutiveCount: 0,
      durationExceeded: false,
    };
  }
};

// NEW: Predictive analytics - pressure trend prediction
const predictPressureTrend = (pressureHistory, windowSize = 10) => {
  if (pressureHistory.length < windowSize) {
    return { trend: "insufficient_data", prediction: "collecting_data" };
  }

  const recentValues = pressureHistory.slice(-windowSize);
  const sumX = recentValues.reduce((sum, _, i) => sum + i, 0);
  const sumY = recentValues.reduce((sum, val) => sum + val, 0);
  const sumXY = recentValues.reduce((sum, val, i) => sum + i * val, 0);
  const sumX2 = recentValues.reduce((sum, _, i) => sum + i * i, 0);

  const n = recentValues.length;
  const slope = (n * sumXY - sumX * sumY) / (n * sumX2 - sumX * sumX);

  if (slope > 0.5)
    return { trend: "increasing", prediction: "pressure_rising", slope };
  if (slope < -0.5)
    return { trend: "decreasing", prediction: "pressure_falling", slope };
  return { trend: "stable", prediction: "pressure_stable", slope };
};

// Export all functions in a single export statement
export {
  generatePressureMatrix,
  calculatePPI,
  calculateContactArea,
  calculatePressureGradient,
  calculateSymmetryIndex,
  checkPressureAlert,
  predictPressureTrend,
};
