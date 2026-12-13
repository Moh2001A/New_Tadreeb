import { Page } from "./ProviderPageUI";
import ChatPanel from "../../components/shared/ChatPanel";

// Training provider messages: conversations with its applicants/trainees and the academic supervisor.
export default function ProviderMessages() {
  return (
    <Page title="الرسائل" subtitle="تواصل مع الطلبة المتقدمين لفرصك والمشرف الأكاديمي.">
      <ChatPanel />
    </Page>
  );
}
