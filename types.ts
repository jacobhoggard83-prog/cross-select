
export interface Member {
  id: string;
  name: string;
  email: string;
  wins: number;
  avatar?: string; // Base64 encoded image string
}

export interface Team {
  id: string;
  name: string;
  members: Member[];
  motto?: string;
  hexColor?: string;
}

export interface DailyChallenge {
  clue: string;
  answerLength: number;
  hint: string;
  category: string;
}

export interface RoundLog {
  id: string;
  timestamp: string;
  teams: Team[];
  winnerTeamId: string;
}

export interface AppState {
  members: Member[];
  currentTeams: Team[];
  lastGenerated: string | null;
  history: RoundLog[];
}