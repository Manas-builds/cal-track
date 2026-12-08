import { OnboardingGuard } from "@/components/layout/OnboardingGuard";
import { TabBar } from "@/components/layout/TabBar";
import { OfflineBanner } from "@/components/pwa/StatusBanner";

export default function AppLayout({ children }: LayoutProps<"/">) {
  return (
    <>
      <OnboardingGuard />
      <OfflineBanner />
      <main className="mx-auto w-full max-w-[440px] px-5 pb-36" style={{ paddingTop: "calc(20px + env(safe-area-inset-top))" }}>
        {children}
      </main>
      <TabBar />
    </>
  );
}
