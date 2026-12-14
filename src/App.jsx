import { Loader2 } from "lucide-react";
import { NavBar } from "./components/NavBar";
import { useAppState } from "./hooks/useAppState";
import { HomeView } from "./pages/HomeView";
import { SearchResultsView } from "./pages/SearchResultsView";
import { DetailView } from "./pages/DetailView";
import { TrendView } from "./pages/TrendView";
import { DictionaryView } from "./pages/DictionaryView";
import { ArchiveView } from "./pages/ArchiveView";
import { AuthView } from "./pages/AuthView";
import { MyPageView } from "./pages/MyPageView";
import { EditProfileView } from "./pages/EditProfileView";
import { ScrapsView } from "./pages/ScrapsView";
import { AdminUsersView } from "./pages/AdminUsersView";
import { AdminCategoriesView } from "./pages/AdminCategoriesView";
import { AdminStatsView } from "./pages/AdminStatsView";
import { CategoriesContext } from "./lib/categoriesContext";
import { SubmitMemeView } from "./pages/SubmitMemeView";
import { MySubmissionsView } from "./pages/MySubmissionsView";
import { SubmissionQueueView } from "./pages/SubmissionQueueView";
import { RegisterMemeView } from "./pages/RegisterMemeView";
import { usePageMeta } from "./lib/usePageMeta";

export default function App() {
  const {
    view,
    setView,
    user,
    setUser,
    memes,
    memesLoading,
    categories,
    refreshCategories,
    memeById,
    refreshMemes,
    scraps,
    toggleScrap,
    recentlyViewed,
    logout,
  } = useAppState();
  usePageMeta(view, { memeById, count: memes.length, loading: memesLoading });

  return (
    <CategoriesContext.Provider value={categories}>
      <div className="font-sans-kr min-h-screen text-neutral-900">
        <NavBar view={view} setView={setView} user={user} onLogout={logout} memes={memes} />

        {memesLoading ? (
          <div className="flex items-center justify-center py-32 text-neutral-400">
            <Loader2 size={22} className="animate-spin" />
          </div>
        ) : (
          // view가 바뀔 때마다 key도 바뀌어서 매번 새로 마운트되고, 그때 page-transition 애니메이션이 자동으로 재생됨.
          // 화면이 뚝뚝 끊기듯 바뀌는 느낌을 없애려는 용도(그냥 CSS 애니메이션이라 라이브러리 없이 처리).
          <div key={`${view.name}:${view.id ?? ""}:${view.query ?? ""}:${view.ts ?? ""}`} className="page-transition">
            {view.name === "home" && <HomeView setView={setView} memes={memes} />}
            {view.name === "search" && <SearchResultsView query={view.query} setView={setView} memes={memes} />}
            {view.name === "detail" && (
              <DetailView
                id={view.id}
                setView={setView}
                user={user}
                scraps={scraps}
                toggleScrap={toggleScrap}
                memeById={memeById}
                refreshMemes={refreshMemes}
              />
            )}
            {view.name === "trend" && <TrendView setView={setView} memes={memes} />}
            {view.name === "dictionary" && <DictionaryView setView={setView} memes={memes} user={user} initialCat={view.cat} />}
            {view.name === "archive" && <ArchiveView setView={setView} memes={memes} />}
            {view.name === "auth" && <AuthView setView={setView} onAuth={setUser} />}
            {view.name === "mypage" && (
              <MyPageView
                user={user}
                scraps={scraps}
                recentlyViewed={recentlyViewed}
                setView={setView}
                memes={memes}
                memeById={memeById}
              />
            )}
            {view.name === "editProfile" && <EditProfileView user={user} onUpdate={setUser} setView={setView} />}
            {view.name === "scraps" && (
              <ScrapsView user={user} scraps={scraps} toggleScrap={toggleScrap} setView={setView} memeById={memeById} />
            )}
            {view.name === "admin" && <AdminUsersView user={user} />}
            {view.name === "adminStats" && <AdminStatsView user={user} setView={setView} />}
            {view.name === "adminCategories" && (
              <AdminCategoriesView user={user} categories={categories} memes={memes} refreshCategories={refreshCategories} />
            )}
            {view.name === "submit" && <SubmitMemeView user={user} setView={setView} />}
            {view.name === "mySubmissions" && <MySubmissionsView user={user} setView={setView} />}
            {view.name === "submissionQueue" && <SubmissionQueueView user={user} setView={setView} />}
            {view.name === "registerMeme" && (
              <RegisterMemeView user={user} setView={setView} memes={memes} refreshMemes={refreshMemes} prefill={view.prefill} />
            )}
            {view.name === "editMeme" &&
              (memeById(view.id) ? (
                <RegisterMemeView
                  user={user}
                  setView={setView}
                  memes={memes}
                  refreshMemes={refreshMemes}
                  editing={memeById(view.id)}
                />
              ) : (
                <div className="max-w-3xl mx-auto px-5 py-20 text-center text-neutral-500">밈을 찾을 수 없어.</div>
              ))}
          </div>
        )}

        <footer className="border-t border-neutral-200 mt-16 py-8">
          <div className="max-w-5xl mx-auto px-5 flex flex-col sm:flex-row sm:items-center justify-between gap-4">
            <div>
              <div className="font-serif-kr text-sm brand-gradient-text inline-block">유행도감</div>
              <p className="text-xs text-neutral-400 mt-1">한 시대를 지나간 말과 현상을, 근거와 함께.</p>
            </div>
            <nav className="flex flex-wrap gap-x-5 gap-y-2 text-xs text-neutral-500">
              {[
                ["trend", "트렌드"],
                ["dictionary", "밈 사전"],
                ["archive", "역사"],
                ["submit", "제보하기"],
              ].map(([name, label]) => (
                <button key={name} onClick={() => setView({ name })} className="hover:text-neutral-900 transition-colors">
                  {label}
                </button>
              ))}
            </nav>
          </div>
        </footer>
      </div>
    </CategoriesContext.Provider>
  );
}
