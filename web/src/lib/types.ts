export interface PetRecord {
  id: string;
  name: string;
  species: "Dog" | "Cat";
  breed: string;
  age_months: number;
  gender: string;
  health: string;
  vaccinated: string;
  dewormed: string;
  sterilized: string;
  state: string;
  photo_amt: number;
  urgency_prob: number;
  bounty_rm: number;
  bounty_label: string;
  desc: string;
}

export interface MatchResult {
  pet: PetRecord;
  visualSim: number; // 0..1
  blendedScore: number; // 0..1
  rank: number;
}

export interface SamplePet {
  file: string;
  label: string;
  species: "Dog" | "Cat";
}

export interface InferenceTelemetry {
  inferenceMs: number;
  searchMs: number;
  dHash: string;
  isDuplicateUpload: boolean;
  catalogSize: number;
}
