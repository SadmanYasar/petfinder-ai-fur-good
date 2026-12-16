import type { PetRecord } from "./types";

function loadImage(src: string): Promise<HTMLImageElement> {
  return new Promise((resolve, reject) => {
    const img = new Image();
    img.crossOrigin = "anonymous";
    img.onload = () => resolve(img);
    img.onerror = reject;
    img.src = src;
  });
}

function drawCover(
  ctx: CanvasRenderingContext2D,
  img: HTMLImageElement,
  x: number,
  y: number,
  w: number,
  h: number,
  radius: number
) {
  ctx.save();
  ctx.beginPath();
  ctx.roundRect(x, y, w, h, radius);
  ctx.clip();

  const imgRatio = img.width / img.height;
  const boxRatio = w / h;
  let sx = 0, sy = 0, sw = img.width, sh = img.height;
  if (imgRatio > boxRatio) {
    sw = img.height * boxRatio;
    sx = (img.width - sw) / 2;
  } else {
    sh = img.width / boxRatio;
    sy = (img.height - sh) / 2;
  }
  ctx.drawImage(img, sx, sy, sw, sh, x, y, w, h);
  ctx.restore();
}

/** Generate a downloadable 1080x1350 PetFinder.my Twin Sponsor Keepsake Card PNG. */
export async function downloadKeepsakeCard(params: {
  userPhotoUrl: string;
  pet: PetRecord;
  visualSim: number;
  amountRm: number;
  donorName: string;
}) {
  const { userPhotoUrl, pet, visualSim, amountRm, donorName } = params;
  const [userImg, twinImg] = await Promise.all([
    loadImage(userPhotoUrl),
    loadImage(`/pets/${pet.id}.jpg`),
  ]);

  const canvas = document.createElement("canvas");
  canvas.width = 1080;
  canvas.height = 1350;
  const ctx = canvas.getContext("2d");
  if (!ctx) return;

  // Warm PetFinder cream background
  ctx.fillStyle = "#FFF8DC";
  ctx.fillRect(0, 0, 1080, 1350);

  // Top PetFinder Blue header bar
  ctx.fillStyle = "#1877F2";
  ctx.fillRect(0, 0, 1080, 150);

  // Gold accent strip
  ctx.fillStyle = "#F7B924";
  ctx.fillRect(0, 150, 1080, 14);

  // Header text
  ctx.fillStyle = "#FFFFFF";
  ctx.font = "bold 44px system-ui, -apple-system, sans-serif";
  ctx.fillText("Shelter Twin · AI Fur Good", 64, 94);

  ctx.fillStyle = "#FFE27A";
  ctx.font = "600 24px system-ui, -apple-system, sans-serif";
  ctx.fillText("TWIN SPONSOR KEEPSAKE CARD (SANDBOX DEMO)", 64, 130);

  // White card sheet
  ctx.fillStyle = "#FFFFFF";
  ctx.beginPath();
  ctx.roundRect(54, 210, 972, 1020, 32);
  ctx.fill();
  ctx.strokeStyle = "#E8DFC5";
  ctx.lineWidth = 3;
  ctx.stroke();

  // Two side-by-side photos
  drawCover(ctx, userImg, 96, 260, 420, 460, 24);
  drawCover(ctx, twinImg, 564, 260, 420, 460, 24);

  // Match pill in center
  ctx.fillStyle = "#1877F2";
  ctx.beginPath();
  ctx.roundRect(450, 456, 180, 64, 32);
  ctx.fill();
  ctx.fillStyle = "#FFFFFF";
  ctx.font = "bold 28px system-ui, -apple-system, sans-serif";
  ctx.textAlign = "center";
  ctx.fillText(`${Math.round(visualSim * 100)}% Twin`, 540, 498);

  // Labels under photos
  ctx.fillStyle = "#4A5568";
  ctx.font = "600 26px system-ui, -apple-system, sans-serif";
  ctx.fillText("Your Pet", 306, 764);
  ctx.fillStyle = "#1877F2";
  ctx.fillText(`${pet.name} (${pet.state})`, 774, 764);

  // Adoption Green sponsorship banner
  ctx.fillStyle = "#28A745";
  ctx.beginPath();
  ctx.roundRect(96, 816, 888, 96, 20);
  ctx.fill();
  ctx.fillStyle = "#FFFFFF";
  ctx.font = "bold 34px system-ui, -apple-system, sans-serif";
  ctx.fillText(`Sponsored RM ${amountRm} · ${pet.bounty_label}`, 540, 876);

  // Impact stats
  ctx.textAlign = "left";
  ctx.fillStyle = "#1A202C";
  ctx.font = "bold 32px system-ui, -apple-system, sans-serif";
  ctx.fillText(`Thank you, ${donorName || "Kind Animal Lover"}!`, 96, 986);

  ctx.fillStyle = "#4A5568";
  ctx.font = "400 26px system-ui, -apple-system, sans-serif";
  ctx.fillText(
    `${pet.name} is a ${pet.age_months}-month-old ${pet.breed} with a ${Math.round(pet.urgency_prob * 100)}% long-stay risk.`,
    96,
    1038
  );
  ctx.fillText(
    "Your micro-sponsorship directly supports shelter food & vet care.",
    96,
    1080
  );

  // Footer stamp
  ctx.fillStyle = "#718096";
  ctx.font = "500 22px system-ui, -apple-system, sans-serif";
  ctx.fillText("Built for PetFinder.my AI Fur Good Hackathon · Simulated Demo (Starter Dataset)", 96, 1180);

  const link = document.createElement("a");
  link.download = `petfinder-twin-${pet.name.toLowerCase().replace(/[^a-z0-9]/g, "")}.png`;
  link.href = canvas.toDataURL("image/png");
  link.click();
}
