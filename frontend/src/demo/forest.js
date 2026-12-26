// Reads the forests written by ml-service/scripts/export_for_browser.py, which explains the format.
const LEAF = 200;

function unpack(text, Numbers) {
  const letters = atob(text);
  const bytes = new Uint8Array(letters.length);
  for (let at = 0; at < letters.length; at += 1) bytes[at] = letters.charCodeAt(at);
  return new Numbers(bytes.buffer);
}

// Gives the tables of the file, such as "classes", and a function for the probabilities of one input.
export function readForest({ columns, trees, ...file }) {
  const nodes = unpack(file.nodes, Uint8Array);
  const thresholds = unpack(file.thresholds, Float32Array);
  const leafClasses = unpack(file.leafClasses, Uint8Array);
  const leafShares = unpack(file.leafShares, Float32Array);

  // Where the branch "above the threshold" of a node starts, and where the numbers of a node are found.
  const above = new Uint32Array(nodes.length);
  const numbersAt = new Uint32Array(nodes.length);
  const sharesAt = new Uint32Array(nodes.length);
  const roots = [];
  const waiting = [];
  let threshold = 0;
  let leafClass = 0;
  let leafShare = 0;
  for (let node = 0; node < nodes.length; node += 1) {
    if (node === 0 || nodes[node - 1] >= LEAF) {
      if (waiting.length) above[waiting.pop()] = node;
      else roots.push(node);
    }
    if (nodes[node] < LEAF) {
      numbersAt[node] = threshold;
      threshold += 1;
      waiting.push(node);
    } else {
      const size = nodes[node] - LEAF;
      numbersAt[node] = leafClass;
      sharesAt[node] = leafShare;
      leafClass += size;
      if (size > 1) leafShare += size;
    }
  }
  if (roots.length !== trees) throw new Error(`The model file has ${roots.length} trees instead of ${trees}`);

  function probabilities(input) {
    const row = Float32Array.from(columns, (column) =>
      'is' in column ? Number(input[column.input] === column.is) : (input[column.input] - column.mean) / column.scale
    );
    const sums = file.classes.map(() => 0);
    for (const root of roots) {
      let node = root;
      while (nodes[node] < LEAF) {
        node = row[nodes[node]] <= thresholds[numbersAt[node]] ? node + 1 : above[node];
      }
      const size = nodes[node] - LEAF;
      for (let at = 0; at < size; at += 1) {
        sums[leafClasses[numbersAt[node] + at]] += size === 1 ? 1 : leafShares[sharesAt[node] + at];
      }
    }
    return sums.map((sum) => sum / trees);
  }

  return { ...file, probabilities };
}
