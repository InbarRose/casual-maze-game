import { describe, it, assert, assertEqual } from '../../harness/index.mjs';
import {
  hasBranchingDialogue,
  createDialogueSession,
} from '../../../js/ui/dialogue-tree.js';

describe('UI: Multi-Branch NPC & Lectern Dialogue Nodes (BL-173)', () => {
  const linearNote = {
    title: 'Mason Note',
    text: 'The north bridge holds firm.',
    response: 'We marked the keystone.',
  };

  const branchingLectern = {
    title: 'Archivist Lectern',
    author: 'High Keeper',
    startNodeId: 'intro',
    dialogueNodes: [
      {
        id: 'intro',
        speaker: 'High Keeper',
        text: 'What do you seek in the lower vault?',
        choices: [
          {
            label: 'Ask about the hidden lever',
            nextNodeId: 'lever_clue',
            responseText: 'Listen for the stone plate.',
            hintTag: 'secret',
          },
          {
            label: 'Ask about the exit seal',
            nextNodeId: 'exit_clue',
          },
        ],
      },
      {
        id: 'lever_clue',
        speaker: 'High Keeper',
        text: 'A single-fire floor plate opens the west alcove.',
        choices: [],
      },
      {
        id: 'exit_clue',
        speaker: 'High Keeper',
        text: 'Three ward keys unlock the sanctum archway.',
        choices: [],
      },
    ],
  };

  it('keeps linear notes backward compatible without branching UI', () => {
    assertEqual(hasBranchingDialogue(linearNote), false);
    assertEqual(hasBranchingDialogue(null), false);
    const session = createDialogueSession(linearNote);
    assertEqual(session.getCurrentNode().text, 'The north bridge holds firm.');
    assertEqual(session.isComplete(), true);
  });

  it('navigates branching nodes, records history, and returns response metadata', () => {
    assertEqual(hasBranchingDialogue(branchingLectern), true);
    const session = createDialogueSession(branchingLectern);
    assertEqual(session.getCurrentNode().id, 'intro');
    assertEqual(session.getChoices().length, 2);
    assertEqual(session.isComplete(), false);

    const step = session.selectChoice(0);
    assertEqual(step.node.id, 'lever_clue');
    assertEqual(step.responseText, 'Listen for the stone plate.');
    assertEqual(step.hintTag, 'secret');
    assertEqual(step.completed, true);
    assertEqual(session.getHistory().length, 2);

    session.reset();
    assertEqual(session.getCurrentNode().id, 'intro');
    assertEqual(session.getHistory().length, 1);
  });

  it('supports single-node flat choices[] fallback', () => {
    const flatChoice = {
      text: 'Two carved glyphs glow softly.',
      choices: [{ label: 'Touch sun glyph', responseText: 'Warmth fills the hall.' }],
    };
    assertEqual(hasBranchingDialogue(flatChoice), true);
    const session = createDialogueSession(flatChoice);
    const res = session.selectChoice(0);
    assertEqual(res.responseText, 'Warmth fills the hall.');
    assertEqual(res.completed, true);
  });
});
