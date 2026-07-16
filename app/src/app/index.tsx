import Head from 'expo-router/head';
import { StepWellApp } from '@/components/app-shell';

export default function HomeScreen() {
  return (
    <>
      <Head>
        <title>StepWell AI 生活助手</title>
        <meta
          name="description"
          content="給學生的 AI 微習慣生活助手：快速記錄、一次只做一小步，並保留人工確認與安全 fallback。"
        />
      </Head>
      <StepWellApp />
    </>
  );
}
