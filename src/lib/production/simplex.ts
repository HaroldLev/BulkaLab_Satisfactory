const EPS = 1e-8
const MAX_ITERATIONS = 20000

export type LinearProgramStatus = 'optimal' | 'infeasible' | 'unbounded' | 'numerical'

export interface LinearProgramResult {
  status: LinearProgramStatus
  objective: number
  values: number[]
}

/**
 * Two-phase simplex for max cᵀx subject to A x ≤ b and x ≥ 0.
 * Ported from the public-domain KACTL simplex algorithm.
 */
export function solveLinearProgram(A: number[][], b: number[], c: number[]): LinearProgramResult {
  const m = b.length
  const n = c.length
  if (m === 0) {
    return { status: 'optimal', objective: 0, values: Array(n).fill(0) }
  }

  const B = Array.from({ length: m }, (_, i) => n + i)
  const N = Array.from({ length: n + 1 }, (_, j) => j)
  N[n] = -1
  const D = Array.from({ length: m + 2 }, () => Array(n + 2).fill(0))

  for (let i = 0; i < m; i += 1) {
    for (let j = 0; j < n; j += 1) D[i][j] = A[i][j]
    D[i][n] = -1
    D[i][n + 1] = b[i]
  }
  for (let j = 0; j < n; j += 1) D[m][j] = -c[j]
  D[m + 1][n] = 1

  const pivot = (r: number, s: number) => {
    const inverse = 1 / D[r][s]
    for (let i = 0; i < m + 2; i += 1) {
      if (i === r) continue
      for (let j = 0; j < n + 2; j += 1) {
        if (j !== s) D[i][j] -= D[r][j] * D[i][s] * inverse
      }
    }
    for (let j = 0; j < n + 2; j += 1) {
      if (j !== s) D[r][j] *= inverse
    }
    for (let i = 0; i < m + 2; i += 1) {
      if (i !== r) D[i][s] *= -inverse
    }
    D[r][s] = inverse
    ;[B[r], N[s]] = [N[s], B[r]]
  }

  const simplex = (phase: 1 | 2): boolean => {
    const objectiveRow = phase === 1 ? m + 1 : m
    let iterations = 0
    while (iterations < MAX_ITERATIONS) {
      iterations += 1
      let s = -1
      for (let j = 0; j <= n; j += 1) {
        if (phase === 2 && N[j] === -1) continue
        if (
          s === -1 ||
          D[objectiveRow][j] < D[objectiveRow][s] - EPS ||
          (Math.abs(D[objectiveRow][j] - D[objectiveRow][s]) <= EPS && N[j] < N[s])
        ) {
          s = j
        }
      }
      if (s === -1 || D[objectiveRow][s] >= -EPS) return true

      let r = -1
      for (let i = 0; i < m; i += 1) {
        if (D[i][s] <= EPS) continue
        if (r === -1) {
          r = i
          continue
        }
        const left = D[i][n + 1] / D[i][s]
        const right = D[r][n + 1] / D[r][s]
        if (left < right - EPS || (Math.abs(left - right) <= EPS && B[i] < B[r])) r = i
      }
      if (r === -1) return false
      pivot(r, s)
    }
    throw new Error('Simplex iteration limit reached')
  }

  try {
    let r = 0
    for (let i = 1; i < m; i += 1) {
      if (D[i][n + 1] < D[r][n + 1]) r = i
    }

    if (D[r][n + 1] < -EPS) {
      pivot(r, n)
      if (!simplex(1) || Math.abs(D[m + 1][n + 1]) > EPS) {
        return { status: 'infeasible', objective: Number.NEGATIVE_INFINITY, values: [] }
      }

      const artificialRow = B.indexOf(-1)
      if (artificialRow >= 0) {
        let s = -1
        for (let j = 0; j < n; j += 1) {
          if (Math.abs(D[artificialRow][j]) <= EPS) continue
          if (s === -1 || N[j] < N[s]) s = j
        }
        if (s >= 0) pivot(artificialRow, s)
      }
    }

    if (!simplex(2)) {
      return { status: 'unbounded', objective: Number.POSITIVE_INFINITY, values: [] }
    }

    const values = Array(n).fill(0)
    for (let i = 0; i < m; i += 1) {
      if (B[i] >= 0 && B[i] < n) values[B[i]] = D[i][n + 1]
    }
    return { status: 'optimal', objective: D[m][n + 1], values }
  } catch {
    return { status: 'numerical', objective: Number.NaN, values: [] }
  }
}
