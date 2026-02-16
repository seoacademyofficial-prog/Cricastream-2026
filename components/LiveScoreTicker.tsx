import React, { useEffect, useState, useRef } from 'react';
import { getLiveScores, LiveScoreResult } from '../services/geminiService';
import { Loader2, Radio, ExternalLink, RefreshCw } from 'lucide-react';

const LiveScoreTicker: React.FC = () => {
  const [data, setData] = useState<LiveScoreResult | null>(null);
  const [loading, setLoading] = useState<boolean>(true);
  const [lastUpdated, setLastUpdated] = useState<Date | null>(null);
  const intervalRef = useRef<ReturnType<typeof setInterval> | null>(null);

  const fetchScores = async () => {
    // Don't set full loading state on background refreshes to avoid flickering
    if (!data) setLoading(true);
    
    const result = await getLiveScores();
    setData(result);
    setLastUpdated(new Date());
    setLoading(false);
  };

  useEffect(() => {
    fetchScores();

    // Update every 10 seconds as requested
    intervalRef.current = setInterval(() => {
      fetchScores();
    }, 10000);

    return () => {
      if (intervalRef.current) {
        clearInterval(intervalRef.current);
      }
    };
  }, []);

  // Helper to clean up the AI response text
  const cleanSummaryText = (text: string) => {
    return text
      .split('\n')
      .map(line => line.trim())
      .filter(line => line.length > 0)
      // Remove intro/outro lines common in LLM responses
      .filter(line => !line.toLowerCase().startsWith('based on') && 
                      !line.toLowerCase().includes('updates from') &&
                      !line.toLowerCase().startsWith('here are'))
      // Remove markdown bolding and list bullets
      .map(line => line.replace(/\*\*/g, '').replace(/^[\*\-]\s+/, ''))
      .join('\n');
  };

  return (
    <div className="w-full bg-slate-800/80 border-y border-slate-700 backdrop-blur-sm">
      <div className="max-w-6xl mx-auto">
        <div className="flex flex-col md:flex-row">
          
          {/* Label Section */}
          <div className="bg-brand text-slate-900 px-6 py-3 flex items-center justify-between md:justify-start gap-3 font-bold shrink-0 md:w-auto w-full">
            <div className="flex items-center gap-2">
              <Radio className={`w-5 h-5 ${loading ? '' : 'animate-pulse'}`} />
              <span>LIVE UPDATES</span>
            </div>
            {loading && !data && <Loader2 className="w-4 h-4 animate-spin" />}
          </div>

          {/* Content Section */}
          <div className="flex-1 p-4 md:px-6 flex flex-col justify-center min-h-[80px]">
             {data ? (
               <div className="animate-fade-in">
                 <div className="prose prose-invert prose-p:my-1 prose-p:leading-tight max-w-none">
                    <div className="whitespace-pre-line text-sm md:text-base font-medium text-slate-200">
                      {cleanSummaryText(data.summary)}
                    </div>
                 </div>
                 
                 {/* Metadata Footer */}
                 <div className="mt-3 flex flex-wrap items-center gap-4 text-xs text-slate-500 border-t border-slate-700/50 pt-2">
                    <span className="flex items-center gap-1">
                      <RefreshCw className={`w-3 h-3 ${loading && data ? 'animate-spin' : ''}`} />
                      Updated: {lastUpdated?.toLocaleTimeString()}
                    </span>
                    
                    {data.sources.length > 0 && (
                      <div className="flex flex-wrap items-center gap-2">
                        <span>Sources:</span>
                        {data.sources.slice(0, 3).map((source, idx) => (
                          <a 
                            key={idx} 
                            href={source.uri} 
                            target="_blank" 
                            rel="noopener noreferrer"
                            className="text-brand/70 hover:text-brand hover:underline flex items-center gap-0.5"
                          >
                            {source.title.replace(' - ESPNcricinfo', '').substring(0, 20)}...
                            <ExternalLink className="w-2.5 h-2.5" />
                          </a>
                        ))}
                      </div>
                    )}
                 </div>
               </div>
             ) : (
               <div className="flex items-center gap-2 text-slate-400">
                 <Loader2 className="w-4 h-4 animate-spin" />
                 <span>Fetching latest scores from ESPNcricinfo...</span>
               </div>
             )}
          </div>

        </div>
      </div>
    </div>
  );
};

export default LiveScoreTicker;