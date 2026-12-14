import {
  createInitialQuestions,
  CATEGORY_NAMES,
  getDefaultRevealDurationForQuestion,
  getKaraokeOriginalAudioSrc,
} from "@/lib/quiz-data";
import {
  type GameState,
  type HostAction,
  type Team,
} from "@/types/game";

export function createInitialState(): GameState {
  return {
    categories: [...CATEGORY_NAMES],
    questions: createInitialQuestions(),
    teams: [
      { id: "teamA", name: "Hold A", score: 0, color: "var(--pink)" },
      { id: "teamB", name: "Hold B", score: 0, color: "var(--teal)" },
    ],
    activeQuestion: null,
    audioStopNonce: 0,
    audioControlNonce: 0,
    audioControlCommand: null,
    isAudioPaused: false,
    latestScoreEvent: null,
    updatedAt: Date.now(),
  };
}

function updateTeam(
  teams: Team[],
  teamId: Team["id"],
  updater: (team: Team) => Team,
): Team[] {
  return teams.map((team) => (team.id === teamId ? updater(team) : team));
}

/** Converts host actions to shared state so the screens can follow each playback command. */
export function applyAction(currentState: GameState, action: HostAction): GameState {
  switch (action.type) {
    case "select-question": {
      const question = currentState.questions.find((item) => item.id === action.questionId);
      if (!question || question.asked) {
        return currentState;
      }

      return {
        ...currentState,
        activeQuestion: {
          questionId: action.questionId,
          selectionId: crypto.randomUUID(),
          revealDuration: getDefaultRevealDurationForQuestion(question.categoryId, question.points),
          isAnswerRevealed: false,
          playbackNonce: 0,
          audioStarted: false,
        },
        audioControlCommand: null,
        isAudioPaused: false,
        updatedAt: Date.now(),
      };
    }

    case "set-reveal-duration": {
      if (!currentState.activeQuestion) {
        return currentState;
      }

      return {
        ...currentState,
        activeQuestion: {
          ...currentState.activeQuestion,
          revealDuration: action.revealDuration,
          playbackNonce: currentState.activeQuestion.playbackNonce + 1,
          audioStarted: true,
        },
        audioControlCommand: null,
        isAudioPaused: false,
        updatedAt: Date.now(),
      };
    }

    case "stop-audio": {
      if (!currentState.activeQuestion) {
        return currentState;
      }

      return {
        ...currentState,
        activeQuestion: { ...currentState.activeQuestion, audioStarted: false },
        audioStopNonce: currentState.audioStopNonce + 1,
        audioControlCommand: null,
        isAudioPaused: false,
        updatedAt: Date.now(),
      };
    }

    case "pause-audio": {
      if (!currentState.activeQuestion) {
        return currentState;
      }

      return {
        ...currentState,
        audioControlNonce: currentState.audioControlNonce + 1,
        audioControlCommand: "pause",
        isAudioPaused: true,
        updatedAt: Date.now(),
      };
    }

    case "resume-audio":
    case "play-original-audio":
    case "play-audio-normally": {
      if (!currentState.activeQuestion) {
        return currentState;
      }
      if (action.type !== "resume-audio" &&
        !getKaraokeOriginalAudioSrc(currentState.activeQuestion.questionId)) {
        return currentState;
      }

      return {
        ...currentState,
        activeQuestion: { ...currentState.activeQuestion, audioStarted: true },
        audioControlNonce: currentState.audioControlNonce + 1,
        audioControlCommand: action.type === "resume-audio" ? "resume"
          : action.type === "play-original-audio" ? "original" : "normal",
        isAudioPaused: false,
        updatedAt: Date.now(),
      };
    }

    case "reveal-answer": {
      if (!currentState.activeQuestion) {
        return currentState;
      }

      return {
        ...currentState,
        activeQuestion: {
          ...currentState.activeQuestion,
          isAnswerRevealed: true,
          audioStarted: true,
        },
        // The sound screen may receive a track selection and reveal in the same poll.
        audioControlCommand: currentState.audioControlCommand === "original"
          ? "original"
          : null,
        isAudioPaused: false,
        updatedAt: Date.now(),
      };
    }

    case "close-question": {
      if (!currentState.activeQuestion) {
        return currentState;
      }

      return {
        ...currentState,
        questions: currentState.questions.map((question) =>
          question.id === currentState.activeQuestion?.questionId
            ? { ...question, asked: true }
            : question,
        ),
        activeQuestion: null,
        updatedAt: Date.now(),
      };
    }

    case "cancel-question": {
      if (!currentState.activeQuestion) {
        return currentState;
      }

      return {
        ...currentState,
        activeQuestion: null,
        updatedAt: Date.now(),
      };
    }

    case "award-question": {
      if (!currentState.activeQuestion) {
        return currentState;
      }

      const winningQuestion = currentState.questions.find(
        (question) => question.id === currentState.activeQuestion?.questionId,
      );

      if (!winningQuestion) {
        return currentState;
      }

      return {
        ...currentState,
        teams: updateTeam(currentState.teams, action.teamId, (team) => ({
          ...team,
          score: team.score + winningQuestion.points,
        })),
        latestScoreEvent: {
          teamId: action.teamId,
          points: winningQuestion.points,
          at: Date.now(),
        },
        questions: currentState.questions.map((question) =>
          question.id === winningQuestion.id ? { ...question, asked: true } : question,
        ),
        activeQuestion: null,
        updatedAt: Date.now(),
      };
    }

    case "adjust-score": {
      return {
        ...currentState,
        teams: updateTeam(currentState.teams, action.teamId, (team) => ({
          ...team,
          score: team.score + action.delta,
        })),
        latestScoreEvent:
          action.delta > 0
            ? {
                teamId: action.teamId,
                points: action.delta,
                at: Date.now(),
              }
            : currentState.latestScoreEvent,
        updatedAt: Date.now(),
      };
    }

    case "rename-team": {
      return {
        ...currentState,
        teams: updateTeam(currentState.teams, action.teamId, (team) => ({
          ...team,
          name: action.name.trim() || team.name,
        })),
        updatedAt: Date.now(),
      };
    }

    case "reset-game": {
      return createInitialState();
    }
  }
}
