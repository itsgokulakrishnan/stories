import { neon } from "@neondatabase/serverless";

const maxRequestBytes = 16_384;
const allowedDurations = [30, 60, 180, 600];
const allowedFootage = ["existing", "production", "both"];

type ProjectBrief = {
  projectName: string;
  category: string;
  occasion: string;
  services: string[];
  footage: string;
  description: string;
  expectedDurationSeconds: number;
  aspectRatio: string;
  deadline: string | null;
  budgetInr: number;
  rushDelivery: boolean;
  styles: string[];
  cloudStorageUrl: string | null;
  shootLocation: string | null;
  shootSchedule: string | null;
  crew: string[];
};

function isRecord(value: unknown): value is Record<string, unknown> {
  return typeof value === "object" && value !== null && !Array.isArray(value);
}

function boundedText(
  value: unknown,
  maxLength: number,
  allowEmpty = false,
): value is string {
  if (typeof value !== "string") return false;
  const trimmed = value.trim();
  return trimmed.length <= maxLength && (allowEmpty || trimmed.length > 0);
}

function optionalText(value: unknown, maxLength: number): string | null | undefined {
  if (value === undefined || value === null || value === "") return null;
  if (!boundedText(value, maxLength)) return undefined;
  return value.trim();
}

function stringList(value: unknown, maxItems: number, maxLength: number): value is string[] {
  return (
    Array.isArray(value) &&
    value.length <= maxItems &&
    value.every((item) => boundedText(item, maxLength))
  );
}

function isCalendarDate(value: string): boolean {
  if (!/^\d{4}-\d{2}-\d{2}$/.test(value)) return false;
  const date = new Date(`${value}T00:00:00.000Z`);
  return Number.isFinite(date.getTime()) && date.toISOString().slice(0, 10) === value;
}

function parseProjectBrief(value: unknown): ProjectBrief | null {
  if (!isRecord(value)) return null;

  const {
    projectName,
    category,
    occasion,
    services,
    footage,
    description,
    expectedDurationSeconds,
    aspectRatio,
    deadline,
    budgetInr,
    rushDelivery,
    styles,
    crew,
  } = value;
  const cloudStorageUrl = optionalText(value.cloudStorageUrl, 2048);
  const shootLocation = optionalText(value.shootLocation, 500);
  const shootSchedule = optionalText(value.shootSchedule, 500);
  const parsedDeadline = optionalText(deadline, 10);

  if (
    !boundedText(projectName, 120) ||
    !boundedText(category, 60) ||
    !boundedText(occasion, 100) ||
    !stringList(services, 12, 100) ||
    services.length === 0 ||
    typeof footage !== "string" ||
    !allowedFootage.includes(footage) ||
    !boundedText(description, 5000, true) ||
    typeof expectedDurationSeconds !== "number" ||
    !allowedDurations.includes(expectedDurationSeconds) ||
    !boundedText(aspectRatio, 100) ||
    (parsedDeadline !== null &&
      (parsedDeadline === undefined || !isCalendarDate(parsedDeadline))) ||
    typeof budgetInr !== "number" ||
    !Number.isSafeInteger(budgetInr) ||
    budgetInr <= 0 ||
    typeof rushDelivery !== "boolean" ||
    !stringList(styles, 12, 100) ||
    !stringList(crew, 12, 100) ||
    cloudStorageUrl === undefined ||
    shootLocation === undefined ||
    shootSchedule === undefined
  ) {
    return null;
  }

  if (cloudStorageUrl !== null) {
    try {
      const url = new URL(cloudStorageUrl);
      if (url.protocol !== "http:" && url.protocol !== "https:") return null;
    } catch {
      return null;
    }
  }

  return {
    projectName: projectName.trim(),
    category: category.trim(),
    occasion: occasion.trim(),
    services: services.map((service) => service.trim()),
    footage,
    description: description.trim(),
    expectedDurationSeconds,
    aspectRatio: aspectRatio.trim(),
    deadline: parsedDeadline,
    budgetInr,
    rushDelivery,
    styles: styles.map((style) => style.trim()),
    cloudStorageUrl,
    shootLocation,
    shootSchedule,
    crew: crew.map((member) => member.trim()),
  };
}

export async function POST(request: Request) {
  if (!request.headers.get("content-type")?.includes("application/json")) {
    return Response.json({ error: "Send the project brief as JSON." }, { status: 415 });
  }

  const contentLength = request.headers.get("content-length");
  if (contentLength !== null && Number(contentLength) > maxRequestBytes) {
    return Response.json({ error: "The project brief is too large." }, { status: 413 });
  }

  const bodyText = await request.text();
  if (new TextEncoder().encode(bodyText).byteLength > maxRequestBytes) {
    return Response.json({ error: "The project brief is too large." }, { status: 413 });
  }

  let body: unknown;
  try {
    body = JSON.parse(bodyText);
  } catch {
    return Response.json({ error: "The request body must be valid JSON." }, { status: 400 });
  }

  const project = parseProjectBrief(body);
  if (!project) {
    return Response.json(
      { error: "Please provide a complete, valid project brief." },
      { status: 400 },
    );
  }

  const databaseUrl = process.env.DATABASE_URL;
  if (!databaseUrl) {
    console.error("DATABASE_URL is not configured for project brief submissions.");
    return Response.json(
      { error: "Project submissions are temporarily unavailable." },
      { status: 503 },
    );
  }

  try {
    const sql = neon(databaseUrl);
    const [savedProject] = await sql`
      INSERT INTO project_briefs (
        project_name,
        category,
        occasion,
        services,
        footage,
        description,
        expected_duration_seconds,
        aspect_ratio,
        deadline,
        budget_inr,
        rush_delivery,
        styles,
        cloud_storage_url,
        shoot_location,
        shoot_schedule,
        crew
      ) VALUES (
        ${project.projectName},
        ${project.category},
        ${project.occasion},
        ${JSON.stringify(project.services)}::jsonb,
        ${project.footage},
        ${project.description},
        ${project.expectedDurationSeconds},
        ${project.aspectRatio},
        ${project.deadline},
        ${project.budgetInr},
        ${project.rushDelivery},
        ${JSON.stringify(project.styles)}::jsonb,
        ${project.cloudStorageUrl},
        ${project.shootLocation},
        ${project.shootSchedule},
        ${JSON.stringify(project.crew)}::jsonb
      )
      RETURNING id
    `;

    if (!savedProject) {
      console.error("Postgres did not return an ID for the saved project brief.");
      return Response.json(
        { error: "The project brief could not be confirmed as saved." },
        { status: 500 },
      );
    }

    return Response.json({ id: savedProject.id }, { status: 201 });
  } catch (error) {
    console.error("Failed to save project brief in Postgres:", error);
    return Response.json(
      { error: "The project brief could not be saved. Please try again." },
      { status: 500 },
    );
  }
}
