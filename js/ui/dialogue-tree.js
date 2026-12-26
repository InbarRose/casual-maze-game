/**
 * Multi-Branch NPC & Lectern Dialogue Tree Session (BL-173, ADR-0067)
 * Pure, zero-dependency branching dialogue runtime supporting optional
 * `dialogueNodes` / `choices[]` on signposts, lecterns, and wall decor while
 * remaining 100% backward compatible with linear `{ text, response }` entries.
 */

/**
 * Determine whether an entity or inspection payload defines branching dialogue.
 * @param {object|null|undefined} data
 * @returns {boolean}
 */
export function hasBranchingDialogue(data) {
  if (!data || typeof data !== 'object') return false;
  if (Array.isArray(data.dialogueNodes) && data.dialogueNodes.length > 0) return true;
  if (Array.isArray(data.choices) && data.choices.length > 0) return true;
  return false;
}

/**
 * Normalize either `dialogueNodes[]` or flat `{ text, choices[] }` into a node map.
 * @param {object} data
 * @returns {{ rootId: string, nodes: Record<string, object> }}
 */
function normalizeDialogueGraph(data) {
  const nodes = {};

  if (Array.isArray(data?.dialogueNodes) && data.dialogueNodes.length > 0) {
    for (let i = 0; i < data.dialogueNodes.length; i++) {
      const raw = data.dialogueNodes[i];
      const id = String(raw.id || `node_${i}`);
      nodes[id] = {
        id,
        speaker: raw.speaker || data.author || data.title || 'Inscription',
        text: String(raw.text || ''),
        choices: Array.isArray(raw.choices)
          ? raw.choices.map((c, idx) => ({
              label: String(c.label || `Option ${idx + 1}`),
              nextNodeId: c.nextNodeId ? String(c.nextNodeId) : null,
              responseText: c.responseText ? String(c.responseText) : null,
              hintTag: c.hintTag ? String(c.hintTag) : null,
            }))
          : [],
      };
    }
    const rootId = String(data.startNodeId || data.dialogueNodes[0].id || 'node_0');
    return { rootId: nodes[rootId] ? rootId : Object.keys(nodes)[0], nodes };
  }

  // Single root node with choices fallback
  const rootId = 'root';
  nodes[rootId] = {
    id: rootId,
    speaker: data?.author || data?.title || 'Inscription',
    text: String(data?.text || data?.message || ''),
    choices: Array.isArray(data?.choices)
      ? data.choices.map((c, idx) => ({
          label: String(c.label || `Option ${idx + 1}`),
          nextNodeId: c.nextNodeId ? String(c.nextNodeId) : null,
          responseText: c.responseText ? String(c.responseText) : null,
          hintTag: c.hintTag ? String(c.hintTag) : null,
        }))
      : [],
  };
  return { rootId, nodes };
}

export class DialogueTreeSession {
  constructor(data) {
    const graph = normalizeDialogueGraph(data || {});
    this.rootId = graph.rootId;
    this.nodes = graph.nodes;
    this.currentNodeId = this.rootId;
    this.history = [this.rootId];
    this.lastResponse = data?.response ? String(data.response) : null;
  }

  getCurrentNode() {
    return this.nodes[this.currentNodeId] || null;
  }

  getChoices() {
    return this.getCurrentNode()?.choices || [];
  }

  isComplete() {
    return this.getChoices().length === 0;
  }

  getHistory() {
    return [...this.history];
  }

  /**
   * Select a choice by index and transition to its next node when defined.
   * @param {number} index
   * @returns {{ node: object|null, responseText: string|null, completed: boolean, hintTag: string|null }}
   */
  selectChoice(index) {
    const current = this.getCurrentNode();
    if (!current || index < 0 || index >= current.choices.length) {
      return {
        node: current,
        responseText: this.lastResponse,
        completed: this.isComplete(),
        hintTag: null,
      };
    }

    const choice = current.choices[index];
    this.lastResponse = choice.responseText || this.lastResponse;

    if (choice.nextNodeId && this.nodes[choice.nextNodeId]) {
      this.currentNodeId = choice.nextNodeId;
      this.history.push(this.currentNodeId);
    }

    const nextNode = this.getCurrentNode();
    return {
      node: nextNode,
      responseText: choice.responseText || null,
      completed: !choice.nextNodeId || this.isComplete(),
      hintTag: choice.hintTag || null,
    };
  }

  reset() {
    this.currentNodeId = this.rootId;
    this.history = [this.rootId];
    this.lastResponse = null;
  }
}

export function createDialogueSession(data) {
  return new DialogueTreeSession(data);
}
