export const POINT_VALUES = [100, 200, 300, 400, 500] as const;

export type RevealDuration = number | "full";

export type QuizQuestion = {
  id: string;
  categoryId: string;
  categoryName: string;
  points: (typeof POINT_VALUES)[number];
  audioSrc?: string;
  answer: string;
  prompt?: string;
  chronologySongs?: {
    title: string;
    release: string;
  }[];
  asked: boolean;
};

export type Team = {
  id: "teamA" | "teamB";
  name: string;
  score: number;
  color: string;
};

export type ActiveQuestion = {
  questionId: string;
  selectionId?: string;
  revealDuration: RevealDuration;
  isAnswerRevealed: boolean;
  playbackNonce: number;
  audioStarted?: boolean;
};

export type GameState = {
  categories: string[];
  questions: QuizQuestion[];
  teams: Team[];
  activeQuestion: ActiveQuestion | null;
  audioStopNonce: number;
  audioControlNonce: number;
  audioControlCommand: "pause" | "resume" | "normal" | "original" | null;
  isAudioPaused: boolean;
  latestScoreEvent: {
    teamId: Team["id"];
    points: number;
    at: number;
  } | null;
  updatedAt: number;
};

export type HostAction =
  | {
      type: "select-question";
      questionId: string;
    }
  | {
      type: "set-reveal-duration";
      revealDuration: RevealDuration;
    }
  | {
      type: "reveal-answer";
    }
  | {
      type: "close-question";
    }
  | {
      type: "cancel-question";
    }
  | {
      type: "award-question";
      teamId: Team["id"];
    }
  | {
      type: "stop-audio";
    }
  | {
      type: "pause-audio";
    }
  | {
      type: "resume-audio";
    }
  | {
      type: "play-audio-normally";
    }
  | {
      type: "play-original-audio";
    }
  | {
      type: "adjust-score";
      teamId: Team["id"];
      delta: number;
    }
  | {
      type: "rename-team";
      teamId: Team["id"];
      name: string;
    }
  | {
      type: "reset-game";
    };
