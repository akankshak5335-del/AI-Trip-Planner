import Hero from "./_components/Hero";
import Features from "./_components/Features";
import { PopularCityList } from "./_components/PopularCityList";
import Footer from "./_components/Footer";

export default function Home() {
  return (
    <div className="pt-16">
      <Hero />
      <Features />
      <PopularCityList />
      <Footer />
    </div>
  );
}