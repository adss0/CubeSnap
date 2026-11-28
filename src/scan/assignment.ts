/**
 * Minimum-cost assignment on a square cost matrix (Hungarian algorithm, O(n³)).
 * Returns, for each row, the column it is assigned to.
 */
export const solveAssignment = (cost: readonly (readonly number[])[]): number[] => {
  const n = cost.length
  const u = new Float64Array(n + 1)
  const v = new Float64Array(n + 1)
  // rowOfColumn[j] = row matched to column j (1-based, 0 = none)
  const rowOfColumn = new Int32Array(n + 1)
  const way = new Int32Array(n + 1)

  for (let row = 1; row <= n; row++) {
    rowOfColumn[0] = row
    let column = 0
    const minSlack = new Float64Array(n + 1).fill(Infinity)
    const used = new Uint8Array(n + 1)
    do {
      used[column] = 1
      const i = rowOfColumn[column]
      let delta = Infinity
      let next = 0
      for (let j = 1; j <= n; j++) {
        if (used[j]) continue
        const slack = cost[i - 1][j - 1] - u[i] - v[j]
        if (slack < minSlack[j]) {
          minSlack[j] = slack
          way[j] = column
        }
        if (minSlack[j] < delta) {
          delta = minSlack[j]
          next = j
        }
      }
      for (let j = 0; j <= n; j++) {
        if (used[j]) {
          u[rowOfColumn[j]] += delta
          v[j] -= delta
        } else {
          minSlack[j] -= delta
        }
      }
      column = next
    } while (rowOfColumn[column] !== 0)
    do {
      const previous = way[column]
      rowOfColumn[column] = rowOfColumn[previous]
      column = previous
    } while (column !== 0)
  }

  const result = new Array<number>(n)
  for (let j = 1; j <= n; j++) result[rowOfColumn[j] - 1] = j - 1
  return result
}
