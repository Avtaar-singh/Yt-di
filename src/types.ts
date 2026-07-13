export interface ConnectedAccount {
  connected: boolean;
  usernameOrName?: string;
  avatarUrl?: string;
  id?: string;
  subscribersOrFollowers?: string;
  videoOrPostCount?: string;
  latestContent?: string[]; // list of latest video titles/posts
  messages?: string[];      // latest Instagram messages/notifications
}

export interface CreatorProfile {
  name: string;
  niche: string;
  platform: 'youtube' | 'instagram' | 'both';
  audience: string;
  goals: string;
  customMemory: string;
  // Study/Education Memory Fields
  studyFocus?: string;     // e.g., "Physics, UPSC, Class 12, Competitive Exams"
  studyGoals?: string;     // e.g., "Daily 4 hours study, crack JEE, improve Math"
  studyMemory?: string;    // Any custom study instructions or notes to always remember
  // Connected Accounts State
  youtubeAccount?: ConnectedAccount;
  instagramAccount?: ConnectedAccount;
  // Astrology & Beliefs Profile Fields
  astroZodiac?: string;
  luckyNumbers?: string;
  spiritualBeliefs?: string;
  handleMockersTip?: string;
}

export interface GroundingChunk {
  web?: {
    uri: string;
    title: string;
  };
}

export interface Message {
  id: string;
  role: 'user' | 'model';
  text: string;
  timestamp: string;
  imageAttached?: string; // base64 string
  groundingChunks?: GroundingChunk[];
}

export interface CreatorState {
  profile: CreatorProfile;
  messages: Message[];
  suggestedIdeas: VideoIdea[];
}

export interface VideoIdea {
  id: string;
  title: string;
  platform: 'youtube' | 'instagram';
  type: 'short' | 'long' | 'reel';
  hook: string;
  description: string;
  tags: string[];
  suggestedAt: string;
  // Content Planner additions
  scheduledDate?: string; // format: YYYY-MM-DD
  scheduledTime?: string; // format: HH:MM
  status?: 'unscheduled' | 'scheduled' | 'completed';
}
