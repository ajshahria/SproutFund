import type { PublicStats } from "@/types";
import type { TopCampaign } from "../TopFunded";
import clinic from "./clinic.svg";
import library from "./library.svg";
import mangrove from "./mangrove.svg";
import mural from "./mural.svg";
import repair from "./repair.svg";
import solar from "./solar.svg";

// Sample data until T16 connects the API. Delete this folder then.

export const sampleCampaigns: TopCampaign[] = [
  {
    _id: "sample-1",
    campaign_title: "Solar lamps for a riverside night school",
    campaign_image_url: solar.src,
    amount_raised: 8420,
  },
  {
    _id: "sample-2",
    campaign_title: "Replant 2,000 mangroves along the estuary",
    campaign_image_url: mangrove.src,
    amount_raised: 7150,
  },
  {
    _id: "sample-3",
    campaign_title: "A mobile clinic for hill villages",
    campaign_image_url: clinic.src,
    amount_raised: 6380,
  },
  {
    _id: "sample-4",
    campaign_title: "Children paint the station wall mural",
    campaign_image_url: mural.src,
    amount_raised: 4900,
  },
  {
    _id: "sample-5",
    campaign_title: "Open a Saturday repair café",
    campaign_image_url: repair.src,
    amount_raised: 3275,
  },
  {
    _id: "sample-6",
    campaign_title: "Story books for the market library",
    campaign_image_url: library.src,
    amount_raised: 2640,
  },
];

export const sampleStats: PublicStats = {
  campaigns: 48,
  supporters: 1260,
  creditsRaised: 86400,
};
