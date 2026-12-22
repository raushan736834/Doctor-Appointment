import React, { useEffect, useState } from "react";
import { useLocation } from "react-router-dom";
import Banner from "./Banner";
import SpecialistDoctorsFinder from "./SpecialistDoctorFinder";
import FAQPage from "./FnQ";
import ExampleUsage from "./ServiceMainComponent";
import UserfeedBack from "./UserfeedBack";
import HowItWorks from "./HowItWorks";
import HomepageShimmer from "../../Shimmer/HomepageShimmer";

import {useCatalog,useCities} from "../../../query/directory";
const Index = () => {
  const location = useLocation();
  const catalog = useCatalog();
  const cityList = useCities();
  const {data:specialists=[]}=catalog;
  const {data:cities=[]}=cityList;
  const isInitialLoading=catalog.isPending || cityList.isPending;
  const [isSearching, setIsSearching] = useState(false);

  useEffect(() => {
    // Check if there's a hash in the URL (e.g., #faq)
    if (location.hash === "#faq") {
      // Small delay to ensure the component is rendered
      setTimeout(() => {
        const faqElement = document.getElementById("faq");
        if (faqElement) {
          faqElement.scrollIntoView({
            behavior: "smooth",
            block: "start",
          });
        }
      }, 100);
    }
  }, [location.hash]);

  if (isInitialLoading) {
    return <HomepageShimmer />;
  }

  return (
    <div>
      {(catalog.isError||cityList.isError)&&<p role="alert">Directory unavailable. <button onClick={()=>{if(catalog.isError)catalog.refetch();if(cityList.isError)cityList.refetch()}}>Retry</button></p>}
      <Banner 
        cities={cities} 
        specialists={specialists} 
        isLoading={isSearching}
        setIsLoading={setIsSearching}
      />
       <SpecialistDoctorsFinder />
      {/* <ExampleUsage /> */}
      <HowItWorks />
      <UserfeedBack />
      <FAQPage />
    </div>
  );
};
export default Index;
