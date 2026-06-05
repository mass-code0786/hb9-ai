import { Queue } from "bullmq";
import { runMockCampaign } from "@/lib/campaign-runner";

type CampaignJob = { campaignId: string };

let queue: Queue<CampaignJob> | null = null;

export function getCallQueue() {
  if (!process.env.REDIS_URL) return null;
  if (!queue) {
    queue = new Queue<CampaignJob>("zenith-call-jobs", {
      connection: { url: process.env.REDIS_URL }
    });
  }
  return queue;
}

export async function enqueueCampaign(campaignId: string) {
  const callQueue = getCallQueue();
  if (!callQueue) {
    return runMockCampaign(campaignId);
  }

  await callQueue.add("run-campaign", { campaignId });
  return { queued: 1, mode: "bullmq" };
}

export async function removePendingJobsForPhone(_phone: string) {
  const callQueue = getCallQueue();
  if (!callQueue) return { removed: 0, mode: "local" };

  const jobs = await callQueue.getJobs(["waiting", "delayed"]);
  let removed = 0;
  for (const job of jobs) {
    // Phase 2 local jobs are campaign-level; future provider jobs can include phone.
    if ((job.data as { phone?: string }).phone === _phone) {
      await job.remove();
      removed += 1;
    }
  }
  return { removed, mode: "bullmq" };
}
