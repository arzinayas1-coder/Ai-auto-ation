
import React, { useState, useMemo } from 'react';
import { Sidebar } from './components/Sidebar';
import { Feature } from './types';
import ChatView from './components/ChatView';
import ImageStudio from './components/ImageStudio';
import VideoStudio from './components/VideoStudio';
import AudioStudio from './components/AudioStudio';
import VideoAnalysis from './components/VideoAnalysis';
import { WelcomeScreen } from './components/WelcomeScreen';

const App: React.FC = () => {
  const [currentFeature, setCurrentFeature] = useState<Feature | null>(null);

  const renderContent = () => {
    if (!currentFeature) {
      return <WelcomeScreen />;
    }

    switch (currentFeature) {
      case Feature.FAST_AI_RESPONSES:
        return <ChatView key={Feature.FAST_AI_RESPONSES} feature={Feature.FAST_AI_RESPONSES} />;
      case Feature.THINK_MORE:
        return <ChatView key={Feature.THINK_MORE} feature={Feature.THINK_MORE} />;
      case Feature.GOOGLE_SEARCH:
        return <ChatView key={Feature.GOOGLE_SEARCH} feature={Feature.GOOGLE_SEARCH} />;
      case Feature.GOOGLE_MAPS:
        return <ChatView key={Feature.GOOGLE_MAPS} feature={Feature.GOOGLE_MAPS} />;
      case Feature.IMAGE_ANALYSIS:
        return <ChatView key={Feature.IMAGE_ANALYSIS} feature={Feature.IMAGE_ANALYSIS} />;
      case Feature.IMAGE_GENERATION:
      case Feature.IMAGE_EDITING:
        return <ImageStudio />;
      case Feature.VIDEO_GENERATION:
      case Feature.VIDEO_ANIMATION:
        return <VideoStudio />;
      case Feature.VIDEO_ANALYSIS:
        return <VideoAnalysis />;
      case Feature.TTS:
      case Feature.AUDIO_TRANSCRIPTION:
      case Feature.LIVE_CONVERSATION:
        return <AudioStudio />;
      default:
        return <WelcomeScreen />;
    }
  };

  return (
    <div className="flex h-screen bg-gemini-dark text-gray-200">
      <Sidebar currentFeature={currentFeature} setCurrentFeature={setCurrentFeature} />
      <main className="flex-1 flex flex-col overflow-hidden">
        {renderContent()}
      </main>
    </div>
  );
};

export default App;
