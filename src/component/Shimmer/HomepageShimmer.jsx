import Shimmer from "./Shimmer";
export const BannerShimmer = () => <Shimmer variant="banner" label="Loading search…"/>;
export const SpecialistFinderShimmer = () => <Shimmer variant="doctor" panel label="Loading specialists…"/>;
export default function HomepageShimmer(){
  return <Shimmer variant="home" label="Loading homepage…"/>;
}
