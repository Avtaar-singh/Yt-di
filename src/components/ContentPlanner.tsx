import React, { useState } from 'react';
import { VideoIdea } from '../types';
import { 
  Calendar as CalendarIcon, 
  ChevronLeft, 
  ChevronRight, 
  Clock, 
  Plus, 
  Trash2, 
  Check, 
  Youtube, 
  Instagram, 
  CalendarDays, 
  Sparkles, 
  AlertCircle, 
  X,
  PlusCircle,
  FileEdit,
  Play
} from 'lucide-react';

interface ContentPlannerProps {
  lang: 'en' | 'hi';
  suggestedIdeas: VideoIdea[];
  onUpdateIdea: (idea: VideoIdea) => void;
  onDeleteIdea: (id: string) => void;
}

const localTranslations = {
  en: {
    plannerTitle: 'Content Planner',
    plannerSubtitle: 'Drag or click to schedule your upcoming content',
    unscheduledTitle: 'Unscheduled Ideas',
    emptyUnscheduled: 'No unscheduled ideas. Generate some in the Chat Workspace!',
    dragHint: '💡 Drag & drop ideas onto calendar cells to schedule them instantly!',
    touchHint: '📱 Tap any card to schedule or click a date cell to pick!',
    modalTitle: 'Schedule Post',
    selectDate: 'Select Date',
    selectTime: 'Select Time',
    statusLabel: 'Status',
    statusUnscheduled: 'Unscheduled',
    statusScheduled: 'Scheduled',
    statusCompleted: 'Completed / Published',
    saveBtn: 'Save Schedule',
    unscheduleBtn: 'Unschedule',
    deleteBtn: 'Delete Idea',
    months: [
      'January', 'February', 'March', 'April', 'May', 'June',
      'July', 'August', 'September', 'October', 'November', 'December'
    ],
    weekDays: ['Sun', 'Mon', 'Tue', 'Wed', 'Thu', 'Fri', 'Sat'],
    noScheduledEvents: 'Nothing scheduled for this day',
    scheduledCount: 'scheduled',
    typeShort: 'Short',
    typeLong: 'Long Video',
    typeReel: 'Reel',
    hookLabel: 'Visual Hook',
    descLabel: 'Description',
  },
  hi: {
    plannerTitle: 'कंटेंट प्लानर',
    plannerSubtitle: 'आने वाले कंटेंट को शेड्यूल करने के लिए ड्रैग या क्लिक करें',
    unscheduledTitle: 'बिना शेड्यूल वाले विचार (Unscheduled)',
    emptyUnscheduled: 'कोई अनशेड्यूल विचार नहीं हैं। चैट में नए विचारों के लिए कहें!',
    dragHint: '💡 विचारों को तुरंत शेड्यूल करने के लिए कैलेंडर के दिनों पर ड्रैग और ड्रॉप करें!',
    touchHint: '📱 शेड्यूल करने के लिए किसी भी कार्ड पर टैप करें या कैलेंडर के दिन पर क्लिक करें!',
    modalTitle: 'पोस्ट शेड्यूल करें',
    selectDate: 'तारीख चुनें',
    selectTime: 'समय चुनें',
    statusLabel: 'स्थिति (Status)',
    statusUnscheduled: 'अनशेड्यूल (Unscheduled)',
    statusScheduled: 'शेड्यूल किया गया (Scheduled)',
    statusCompleted: 'प्रकाशित / पूरा हो गया (Completed)',
    saveBtn: 'शेड्यूल सेव करें',
    unscheduleBtn: 'अनशेड्यूल करें',
    deleteBtn: 'विचार डिलीट करें',
    months: [
      'जनवरी', 'फरवरी', 'मार्च', 'अप्रैल', 'मई', 'जून',
      'जुलाई', 'अगस्त', 'सितंबर', 'अक्टूबर', 'नवंबर', 'दिसंबर'
    ],
    weekDays: ['रवि', 'सोम', 'मंगल', 'बुध', 'गुरु', 'शुक्र', 'शनि'],
    noScheduledEvents: 'इस दिन कोई पोस्ट शेड्यूल नहीं है',
    scheduledCount: 'शेड्यूल',
    typeShort: 'शॉर्ट (Short)',
    typeLong: 'बड़ी वीडियो (Long Video)',
    typeReel: 'रील (Reel)',
    hookLabel: 'विजुअल हुक (Hook)',
    descLabel: 'विवरण (Description)',
  }
};

export default function ContentPlanner({
  lang,
  suggestedIdeas,
  onUpdateIdea,
  onDeleteIdea
}: ContentPlannerProps) {
  const t = localTranslations[lang];
  const [currentDate, setCurrentDate] = useState(new Date());
  const [selectedDayEvents, setSelectedDayEvents] = useState<string | null>(null); // YYYY-MM-DD
  const [editingIdea, setEditingIdea] = useState<VideoIdea | null>(null);
  const [draggedIdeaId, setDraggedIdeaId] = useState<string | null>(null);
  const [activeTab, setActiveTab] = useState<'calendar' | 'list'>('calendar');

  const currentYear = currentDate.getFullYear();
  const currentMonth = currentDate.getMonth();

  // Helper arrays
  const firstDayOfMonth = new Date(currentYear, currentMonth, 1).getDay();
  const daysInMonth = new Date(currentYear, currentMonth + 1, 0).getDate();

  const handlePrevMonth = () => {
    setCurrentDate(new Date(currentYear, currentMonth - 1, 1));
  };

  const handleNextMonth = () => {
    setCurrentDate(new Date(currentYear, currentMonth + 1, 1));
  };

  // Format date to YYYY-MM-DD helper
  const formatDateString = (year: number, month: number, day: number) => {
    const mm = String(month + 1).padStart(2, '0');
    const dd = String(day).padStart(2, '0');
    return `${year}-${mm}-${dd}`;
  };

  // Filtering ideas
  const scheduledIdeas = suggestedIdeas.filter(idea => idea.scheduledDate);
  const unscheduledIdeas = suggestedIdeas.filter(idea => !idea.scheduledDate);

  // Drag and drop handlers
  const handleDragStart = (e: React.DragEvent, id: string) => {
    e.dataTransfer.setData('text/plain', id);
    setDraggedIdeaId(id);
  };

  const handleDragEnd = () => {
    setDraggedIdeaId(null);
  };

  const handleDragOver = (e: React.DragEvent) => {
    e.preventDefault(); // Required to allow dropping
  };

  const handleDrop = (e: React.DragEvent, dateStr: string) => {
    e.preventDefault();
    const ideaId = e.dataTransfer.getData('text/plain') || draggedIdeaId;
    if (!ideaId) return;

    const idea = suggestedIdeas.find(i => i.id === ideaId);
    if (idea) {
      onUpdateIdea({
        ...idea,
        scheduledDate: dateStr,
        status: 'scheduled',
        scheduledTime: idea.scheduledTime || '12:00'
      });
    }
    setDraggedIdeaId(null);
  };

  // Quick manual scheduling when user clicks a cell with a dragged card
  const handleCellClick = (dateStr: string) => {
    setSelectedDayEvents(dateStr);
  };

  // Render events inside a specific calendar cell
  const getEventsForDate = (dateStr: string) => {
    return scheduledIdeas.filter(idea => idea.scheduledDate === dateStr);
  };

  return (
    <div className="w-full h-full flex flex-col overflow-hidden bg-[#0a0d14]/70 rounded-2xl border border-white/10 shadow-2xl">
      {/* Planner Header */}
      <div className="p-5 border-b border-white/10 bg-gradient-to-r from-cyan-950/20 via-[#0a0d14] to-indigo-950/20 flex flex-col md:flex-row items-start md:items-center justify-between gap-4 shrink-0">
        <div className="flex items-center gap-3">
          <div className="w-10 h-10 rounded-xl bg-gradient-to-br from-indigo-500 to-purple-600 flex items-center justify-center shadow-lg shadow-indigo-500/20 text-white">
            <CalendarDays size={20} className="animate-pulse" />
          </div>
          <div>
            <h2 className="text-sm font-black text-white tracking-wide uppercase flex items-center gap-2">
              {t.plannerTitle}
              <span className="text-[9px] bg-indigo-500/10 text-indigo-300 border border-indigo-500/30 px-2 py-0.5 rounded-full font-bold">
                {scheduledIdeas.length} {t.scheduledCount}
              </span>
            </h2>
            <p className="text-[10px] text-slate-400 font-medium">{t.plannerSubtitle}</p>
          </div>
        </div>

        {/* View Switcher Tabs */}
        <div className="flex bg-black/40 border border-white/10 p-1 rounded-xl w-full md:w-auto self-stretch md:self-auto">
          <button
            onClick={() => setActiveTab('calendar')}
            className={`flex-1 md:flex-initial py-1.5 px-3.5 text-xs font-bold rounded-lg transition-all cursor-pointer ${
              activeTab === 'calendar'
                ? 'bg-gradient-to-r from-indigo-500 to-purple-600 text-white shadow-md'
                : 'text-slate-400 hover:text-white'
            }`}
          >
            {lang === 'hi' ? '📅 कैलेंडर व्यू' : '📅 Calendar View'}
          </button>
          <button
            onClick={() => setActiveTab('list')}
            className={`flex-1 md:flex-initial py-1.5 px-3.5 text-xs font-bold rounded-lg transition-all cursor-pointer ${
              activeTab === 'list'
                ? 'bg-gradient-to-r from-indigo-500 to-purple-600 text-white shadow-md'
                : 'text-slate-400 hover:text-white'
            }`}
          >
            {lang === 'hi' ? '📋 लिस्ट व्यू' : '📋 List View'}
          </button>
        </div>
      </div>

      {/* Info Hint Banner */}
      <div className="px-5 py-2 bg-indigo-500/10 border-b border-indigo-500/20 flex items-center gap-2 text-[10px] text-indigo-300 shrink-0">
        <Sparkles size={12} className="shrink-0 text-cyan-400" />
        <span className="hidden sm:inline">{t.dragHint}</span>
        <span className="sm:hidden">{t.touchHint}</span>
      </div>

      {/* Core Split Layout */}
      <div className="flex-1 flex flex-col lg:flex-row overflow-hidden">
        
        {/* Left Side: Unscheduled Ideas list (Draggable Sidebar) */}
        <div className="w-full lg:w-80 border-r border-white/10 bg-[#06080d]/80 flex flex-col h-1/3 lg:h-full shrink-0">
          <div className="p-4 border-b border-white/5 flex items-center justify-between bg-black/20 shrink-0">
            <h3 className="text-[11px] font-black text-rose-400 uppercase tracking-wider flex items-center gap-1.5">
              <span className="w-1.5 h-1.5 rounded-full bg-rose-500 animate-pulse"></span>
              {t.unscheduledTitle} ({unscheduledIdeas.length})
            </h3>
          </div>

          <div className="flex-1 overflow-y-auto p-4 space-y-3">
            {unscheduledIdeas.length === 0 ? (
              <div className="text-center py-8 px-4 border border-dashed border-white/5 rounded-2xl bg-white/[0.01]">
                <AlertCircle className="mx-auto text-slate-500 mb-2" size={20} />
                <p className="text-[10px] text-slate-400 leading-relaxed font-semibold">{t.emptyUnscheduled}</p>
              </div>
            ) : (
              unscheduledIdeas.map(idea => (
                <div
                  key={idea.id}
                  draggable
                  onDragStart={(e) => handleDragStart(e, idea.id)}
                  onDragEnd={handleDragEnd}
                  onClick={() => setEditingIdea(idea)}
                  className="p-3 bg-white/[0.03] border border-white/5 hover:border-indigo-500/40 hover:bg-white/[0.06] rounded-xl transition-all cursor-grab active:cursor-grabbing group relative shadow-md"
                >
                  <div className="flex items-center justify-between mb-1.5">
                    <span className={`text-[8px] px-2 py-0.5 rounded font-black uppercase tracking-wider flex items-center gap-0.5 ${
                      idea.platform === 'youtube' 
                        ? 'bg-red-500/15 text-red-400 border border-red-500/20' 
                        : 'bg-pink-500/15 text-pink-400 border border-pink-500/20'
                    }`}>
                      {idea.platform === 'youtube' ? <Youtube size={8} /> : <Instagram size={8} />}
                      <span>{t[`type${idea.type.charAt(0).toUpperCase() + idea.type.slice(1)}`] || idea.type}</span>
                    </span>
                    <button
                      onClick={(e) => {
                        e.stopPropagation();
                        // Open manual schedule form directly
                        setEditingIdea({
                          ...idea,
                          scheduledDate: idea.scheduledDate || new Date().toISOString().split('T')[0]
                        });
                      }}
                      className="opacity-0 group-hover:opacity-100 p-1 text-[9px] font-bold text-indigo-400 bg-indigo-500/10 hover:bg-indigo-500/25 border border-indigo-500/30 rounded transition-opacity"
                    >
                      {lang === 'hi' ? '📅 शेड्यूल' : '📅 Schedule'}
                    </button>
                  </div>
                  <h4 className="text-xs font-bold text-white mb-1 group-hover:text-indigo-300 transition-colors line-clamp-1">{idea.title}</h4>
                  <p className="text-[10px] text-slate-400 line-clamp-2 leading-normal mb-1.5">{idea.description}</p>
                  {idea.hook && (
                    <div className="text-[9px] bg-black/40 px-2 py-1 rounded border border-white/5 text-cyan-400 italic line-clamp-1">
                      "{idea.hook}"
                    </div>
                  )}
                </div>
              ))
            )}
          </div>
        </div>

        {/* Right Side: Main Interactive Workspace (Calendar Grid or List view) */}
        <div className="flex-1 flex flex-col h-2/3 lg:h-full overflow-hidden bg-[#080b11]/35">
          {activeTab === 'calendar' ? (
            <div className="flex-1 flex flex-col overflow-hidden p-4">
              
              {/* Calendar Month Selector Header */}
              <div className="flex items-center justify-between mb-4 bg-black/30 border border-white/5 p-3 rounded-2xl shrink-0">
                <button
                  onClick={handlePrevMonth}
                  className="p-1.5 hover:bg-white/10 rounded-xl text-slate-300 hover:text-white transition-colors cursor-pointer"
                >
                  <ChevronLeft size={18} />
                </button>
                <div className="text-xs font-black uppercase tracking-widest text-slate-200">
                  {t.months[currentMonth]} {currentYear}
                </div>
                <button
                  onClick={handleNextMonth}
                  className="p-1.5 hover:bg-white/10 rounded-xl text-slate-300 hover:text-white transition-colors cursor-pointer"
                >
                  <ChevronRight size={18} />
                </button>
              </div>

              {/* Day of week labels */}
              <div className="grid grid-cols-7 gap-2 mb-2 shrink-0 text-center">
                {t.weekDays.map(day => (
                  <div key={day} className="text-[9px] font-black uppercase tracking-wider text-slate-500 py-1">
                    {day}
                  </div>
                ))}
              </div>

              {/* Grid Cells container */}
              <div className="flex-1 grid grid-cols-7 gap-2 overflow-y-auto pr-1 select-none min-h-[220px]">
                {/* Pad preceding empty grid cells */}
                {Array.from({ length: firstDayOfMonth }).map((_, idx) => (
                  <div key={`empty-${idx}`} className="bg-transparent rounded-xl" />
                ))}

                {/* Calendar Date cells */}
                {Array.from({ length: daysInMonth }).map((_, idx) => {
                  const dayNum = idx + 1;
                  const cellDateStr = formatDateString(currentYear, currentMonth, dayNum);
                  const isToday = new Date().toISOString().split('T')[0] === cellDateStr;
                  const dayEvents = getEventsForDate(cellDateStr);

                  return (
                    <div
                      key={`day-${dayNum}`}
                      onDragOver={handleDragOver}
                      onDrop={(e) => handleDrop(e, cellDateStr)}
                      onClick={() => handleCellClick(cellDateStr)}
                      className={`min-h-[50px] p-2 rounded-xl border transition-all cursor-pointer flex flex-col justify-between group relative ${
                        isToday 
                          ? 'bg-indigo-500/5 border-indigo-500/50 hover:border-indigo-400' 
                          : 'bg-white/[0.01] border-white/5 hover:border-white/15 hover:bg-white/[0.03]'
                      } ${selectedDayEvents === cellDateStr ? 'ring-1 ring-cyan-500/50 bg-cyan-500/5' : ''}`}
                    >
                      {/* Cell Day Number Indicator */}
                      <div className="flex justify-between items-center mb-1">
                        <span className={`text-[10px] font-black ${
                          isToday 
                            ? 'text-indigo-400 ring-1 ring-indigo-500/30 px-1.5 py-0.5 rounded-md bg-indigo-500/10' 
                            : 'text-slate-400'
                        }`}>
                          {dayNum}
                        </span>
                        
                        {/* Interactive direct schedule trigger on hover */}
                        <button
                          onClick={(e) => {
                            e.stopPropagation();
                            // Pick the first unscheduled idea and schedule it here, or open empty modal
                            if (unscheduledIdeas.length > 0) {
                              setEditingIdea({
                                ...unscheduledIdeas[0],
                                scheduledDate: cellDateStr,
                                scheduledTime: '12:00'
                              });
                            } else {
                              // If no ideas exist, prompt
                              alert(lang === 'hi' ? 'कृपया पहले चैट बॉक्स में कुछ विचार उत्पन्न करें।' : 'Generate ideas in Chat Workspace first to schedule!');
                            }
                          }}
                          className="opacity-0 group-hover:opacity-100 p-0.5 bg-cyan-500/10 text-cyan-400 hover:bg-cyan-500/20 hover:text-white rounded border border-cyan-500/30 transition-opacity"
                          title="Quick schedule"
                        >
                          <Plus size={10} />
                        </button>
                      </div>

                      {/* Render scheduled post badges */}
                      <div className="space-y-1 overflow-hidden">
                        {dayEvents.map(event => (
                          <div
                            key={event.id}
                            onClick={(e) => {
                              e.stopPropagation();
                              setEditingIdea(event);
                            }}
                            className={`px-1.5 py-0.5 rounded text-[8px] font-extrabold flex items-center justify-between border select-none transition-all hover:scale-102 ${
                              event.platform === 'youtube'
                                ? 'bg-red-500/10 text-red-300 border-red-500/30 hover:bg-red-500/20'
                                : 'bg-pink-500/10 text-pink-300 border-pink-500/30 hover:bg-pink-500/20'
                            }`}
                          >
                            <span className="truncate flex items-center gap-0.5">
                              {event.platform === 'youtube' ? <Youtube size={7} /> : <Instagram size={7} />}
                              <span>{event.title}</span>
                            </span>
                            {event.scheduledTime && (
                              <span className="text-[7px] text-slate-400 shrink-0 font-mono ml-1 bg-black/30 px-1 rounded">
                                {event.scheduledTime}
                              </span>
                            )}
                          </div>
                        ))}
                      </div>
                    </div>
                  );
                })}
              </div>

              {/* Selected Day Agenda Drawer Panel */}
              {selectedDayEvents && (
                <div className="mt-4 p-4 bg-black/40 border border-white/10 rounded-2xl flex flex-col md:flex-row items-start md:items-center justify-between gap-4 animate-fade-in shrink-0">
                  <div className="space-y-1">
                    <h4 className="text-[11px] font-black text-indigo-400 uppercase tracking-widest flex items-center gap-1.5">
                      <CalendarIcon size={12} />
                      <span>{selectedDayEvents} - Agenda</span>
                    </h4>
                    <p className="text-[10px] text-slate-400 font-medium">
                      {getEventsForDate(selectedDayEvents).length === 0 
                        ? t.noScheduledEvents 
                        : `${getEventsForDate(selectedDayEvents).length} scheduled items`}
                    </p>
                  </div>
                  <div className="flex gap-2 w-full md:w-auto">
                    {getEventsForDate(selectedDayEvents).map(event => (
                      <button
                        key={event.id}
                        onClick={() => setEditingIdea(event)}
                        className={`text-[10px] font-bold px-3 py-1.5 rounded-xl border flex items-center gap-1.5 cursor-pointer hover:brightness-110 active:scale-95 transition-all ${
                          event.platform === 'youtube'
                            ? 'bg-red-500/10 text-red-300 border-red-500/30'
                            : 'bg-pink-500/10 text-pink-300 border-pink-500/30'
                        }`}
                      >
                        {event.platform === 'youtube' ? <Youtube size={10} /> : <Instagram size={10} />}
                        <span className="max-w-[120px] truncate">{event.title}</span>
                      </button>
                    ))}
                    <button
                      onClick={() => setSelectedDayEvents(null)}
                      className="px-2.5 py-1.5 bg-white/5 hover:bg-white/10 text-slate-400 hover:text-white rounded-xl text-[10px] font-bold border border-white/5 transition-colors cursor-pointer"
                    >
                      {lang === 'hi' ? 'बंद करें' : 'Dismiss'}
                    </button>
                  </div>
                </div>
              )}
            </div>
          ) : (
            // Beautiful List agenda view
            <div className="flex-1 overflow-y-auto p-5 space-y-4">
              {scheduledIdeas.length === 0 ? (
                <div className="text-center py-16 border border-dashed border-white/5 rounded-2xl bg-white/[0.01]">
                  <CalendarIcon className="mx-auto text-slate-500 mb-3 animate-bounce" size={32} />
                  <p className="text-sm font-bold text-slate-300">{lang === 'hi' ? 'कोई निर्धारित पोस्ट नहीं है' : 'No Scheduled Posts'}</p>
                  <p className="text-xs text-slate-500 mt-1 max-w-sm mx-auto">
                    {lang === 'hi' 
                      ? 'बाईं ओर की सूची से विचार खींचें और उन्हें कैलेंडर में शेड्यूल करें!' 
                      : 'Drag and drop your saved creator ideas from the left list into the calendar cell or click Schedule!'}
                  </p>
                </div>
              ) : (
                <div className="space-y-3">
                  {scheduledIdeas
                    .sort((a, b) => {
                      const dateA = `${a.scheduledDate}T${a.scheduledTime || '00:00'}`;
                      const dateB = `${b.scheduledDate}T${b.scheduledTime || '00:00'}`;
                      return dateA.localeCompare(dateB);
                    })
                    .map(idea => (
                      <div
                        key={idea.id}
                        onClick={() => setEditingIdea(idea)}
                        className="p-4 bg-white/[0.02] border border-white/5 hover:border-indigo-500/40 rounded-2xl flex flex-col md:flex-row md:items-center justify-between gap-4 transition-all cursor-pointer group hover:bg-white/[0.04]"
                      >
                        <div className="flex items-start gap-3.5">
                          <div className={`w-10 h-10 rounded-xl flex items-center justify-center shrink-0 shadow-md ${
                            idea.platform === 'youtube'
                              ? 'bg-gradient-to-br from-red-600 to-rose-700 text-white shadow-red-500/10'
                              : 'bg-gradient-to-br from-pink-500 to-purple-600 text-white shadow-pink-500/10'
                          }`}>
                            {idea.platform === 'youtube' ? <Youtube size={18} /> : <Instagram size={18} />}
                          </div>
                          <div className="space-y-1">
                            <h4 className="text-xs font-black text-white group-hover:text-indigo-300 transition-colors">{idea.title}</h4>
                            <p className="text-[10px] text-slate-400 line-clamp-1">{idea.description}</p>
                            <div className="flex items-center gap-2 mt-1">
                              <span className="text-[8px] bg-white/5 text-slate-400 border border-white/5 px-2 py-0.5 rounded uppercase font-bold tracking-wider">
                                {idea.type}
                              </span>
                              {idea.status === 'completed' && (
                                <span className="text-[8px] bg-emerald-500/10 text-emerald-400 border border-emerald-500/20 px-2 py-0.5 rounded uppercase font-bold tracking-wider flex items-center gap-0.5">
                                  <Check size={8} /> {t.statusCompleted}
                                </span>
                              )}
                            </div>
                          </div>
                        </div>

                        {/* Schedule details container */}
                        <div className="flex items-center gap-4 border-t border-white/5 pt-3 md:border-t-0 md:pt-0 shrink-0">
                          <div className="text-right">
                            <span className="inline-flex items-center gap-1.5 px-2.5 py-1 bg-indigo-500/10 border border-indigo-500/20 rounded-lg text-[10px] font-mono text-indigo-300 font-bold">
                              <CalendarIcon size={10} />
                              <span>{idea.scheduledDate}</span>
                            </span>
                            {idea.scheduledTime && (
                              <span className="inline-flex items-center gap-1.5 px-2 py-1 bg-black/40 border border-white/5 rounded-lg text-[10px] font-mono text-slate-300 font-bold ml-1.5">
                                <Clock size={10} />
                                <span>{idea.scheduledTime}</span>
                              </span>
                            )}
                          </div>
                        </div>
                      </div>
                    ))}
                </div>
              )}
            </div>
          )}
        </div>
      </div>

      {/* DETAILED SCHEDULING MODAL (POPUP) */}
      {editingIdea && (
        <div className="fixed inset-0 bg-black/85 backdrop-blur-md flex items-center justify-center p-4 z-[999] animate-fade-in">
          <div className="w-full max-w-lg bg-[#0c0f16] border border-white/10 rounded-2xl overflow-hidden shadow-2xl flex flex-col">
            
            {/* Modal Header */}
            <div className="p-4 border-b border-white/10 bg-gradient-to-r from-indigo-950/30 to-[#0c0f16] flex items-center justify-between">
              <div className="flex items-center gap-2.5">
                <div className={`w-8 h-8 rounded-lg flex items-center justify-center text-white ${
                  editingIdea.platform === 'youtube' ? 'bg-red-500' : 'bg-pink-500'
                }`}>
                  {editingIdea.platform === 'youtube' ? <Youtube size={16} /> : <Instagram size={16} />}
                </div>
                <div>
                  <h3 className="text-xs font-black text-white uppercase tracking-wider">{t.modalTitle}</h3>
                  <p className="text-[10px] text-slate-400 font-bold">{editingIdea.title}</p>
                </div>
              </div>
              <button
                onClick={() => setEditingIdea(null)}
                className="p-1.5 hover:bg-white/10 rounded-lg text-slate-400 hover:text-white transition-colors cursor-pointer"
              >
                <X size={16} />
              </button>
            </div>

            {/* Modal Body */}
            <div className="p-5 space-y-4 overflow-y-auto max-h-[70vh]">
              
              {/* Custom Editable Fields */}
              <div className="grid grid-cols-2 gap-4">
                
                {/* Scheduled Date picker */}
                <div className="space-y-1">
                  <label className="text-[10px] text-slate-400 font-bold flex items-center gap-1.5 uppercase tracking-wider">
                    <CalendarIcon size={11} className="text-indigo-400" />
                    {t.selectDate}
                  </label>
                  <input
                    id="modal-input-date"
                    type="date"
                    value={editingIdea.scheduledDate || ''}
                    onChange={(e) => setEditingIdea({ ...editingIdea, scheduledDate: e.target.value })}
                    className="w-full px-3 py-2 bg-white/5 border border-white/10 rounded-xl text-xs text-white focus:outline-none focus:ring-2 focus:ring-indigo-500/40"
                  />
                </div>

                {/* Scheduled Time picker */}
                <div className="space-y-1">
                  <label className="text-[10px] text-slate-400 font-bold flex items-center gap-1.5 uppercase tracking-wider">
                    <Clock size={11} className="text-indigo-400" />
                    {t.selectTime}
                  </label>
                  <input
                    id="modal-input-time"
                    type="time"
                    value={editingIdea.scheduledTime || '12:00'}
                    onChange={(e) => setEditingIdea({ ...editingIdea, scheduledTime: e.target.value })}
                    className="w-full px-3 py-2 bg-white/5 border border-white/10 rounded-xl text-xs text-white focus:outline-none focus:ring-2 focus:ring-indigo-500/40"
                  />
                </div>
              </div>

              {/* Status Radio Selector */}
              <div className="space-y-1.5">
                <label className="text-[10px] text-slate-400 font-bold uppercase tracking-wider">
                  {t.statusLabel}
                </label>
                <div className="grid grid-cols-3 gap-2 bg-black/40 border border-white/5 p-1 rounded-xl">
                  {(['unscheduled', 'scheduled', 'completed'] as const).map(st => (
                    <button
                      key={st}
                      type="button"
                      onClick={() => setEditingIdea({ 
                        ...editingIdea, 
                        status: st,
                        // Clean date if moving back to unscheduled
                        scheduledDate: st === 'unscheduled' ? undefined : (editingIdea.scheduledDate || new Date().toISOString().split('T')[0])
                      })}
                      className={`py-1.5 text-[10px] font-bold rounded-lg uppercase tracking-wider transition-all cursor-pointer ${
                        (editingIdea.status === st || (!editingIdea.status && st === 'unscheduled'))
                          ? 'bg-indigo-500/15 border border-indigo-400 text-indigo-300'
                          : 'border border-transparent text-slate-400 hover:text-white'
                      }`}
                    >
                      {st === 'unscheduled' && t.statusUnscheduled}
                      {st === 'scheduled' && t.statusScheduled}
                      {st === 'completed' && t.statusCompleted}
                    </button>
                  ))}
                </div>
              </div>

              {/* Hook Preview */}
              {editingIdea.hook && (
                <div className="space-y-1">
                  <label className="text-[10px] text-cyan-400 font-bold uppercase tracking-wider">
                    🎬 {t.hookLabel}
                  </label>
                  <div className="p-3 bg-cyan-500/5 border border-cyan-500/20 text-cyan-300 text-xs rounded-xl font-medium leading-relaxed italic">
                    "{editingIdea.hook}"
                  </div>
                </div>
              )}

              {/* Description Display/Edit */}
              <div className="space-y-1">
                <label className="text-[10px] text-slate-400 font-bold uppercase tracking-wider">
                  📝 {t.descLabel}
                </label>
                <textarea
                  id="modal-input-description"
                  rows={3}
                  value={editingIdea.description}
                  onChange={(e) => setEditingIdea({ ...editingIdea, description: e.target.value })}
                  className="w-full px-3 py-2 bg-white/5 border border-white/10 rounded-xl text-xs text-slate-300 focus:outline-none focus:ring-2 focus:ring-indigo-500/40 resize-none leading-relaxed"
                />
              </div>

              {/* Extra Tags for grouping */}
              <div className="flex flex-wrap gap-1.5 pt-1">
                {editingIdea.tags.map(tag => (
                  <span key={tag} className="text-[8px] font-black tracking-wider text-slate-400 bg-white/5 border border-white/5 px-2.5 py-0.5 rounded-md uppercase">
                    #{tag}
                  </span>
                ))}
              </div>
            </div>

            {/* Modal Actions */}
            <div className="p-4 bg-black/40 border-t border-white/10 flex flex-col sm:flex-row justify-between gap-3 shrink-0">
              {/* Unschedule or Delete option */}
              <div className="flex gap-2">
                {editingIdea.scheduledDate && (
                  <button
                    id="btn-modal-unschedule"
                    type="button"
                    onClick={() => {
                      onUpdateIdea({
                        ...editingIdea,
                        scheduledDate: undefined,
                        status: 'unscheduled'
                      });
                      setEditingIdea(null);
                    }}
                    className="px-3.5 py-2.5 bg-rose-500/10 hover:bg-rose-500/20 text-rose-400 hover:text-white rounded-xl text-xs font-black uppercase tracking-wider border border-rose-500/20 transition-all cursor-pointer active:scale-95"
                  >
                    {t.unscheduleBtn}
                  </button>
                )}
                
                <button
                  id="btn-modal-delete-idea"
                  type="button"
                  onClick={() => {
                    onDeleteIdea(editingIdea.id);
                    setEditingIdea(null);
                  }}
                  className="p-2.5 bg-red-500/10 hover:bg-red-500/20 text-red-400 hover:text-white rounded-xl text-xs font-black transition-all cursor-pointer"
                  title={t.deleteBtn}
                >
                  <Trash2 size={15} />
                </button>
              </div>

              {/* Save changes */}
              <button
                id="btn-modal-save-schedule"
                type="button"
                onClick={() => {
                  onUpdateIdea(editingIdea);
                  setEditingIdea(null);
                }}
                className="px-5 py-2.5 bg-gradient-to-r from-emerald-500 via-teal-500 to-cyan-500 text-slate-950 font-black text-xs uppercase tracking-wider rounded-xl transition-all shadow-md shadow-emerald-500/15 cursor-pointer active:scale-95 hover:brightness-110 flex items-center justify-center gap-1.5"
              >
                <Check size={14} />
                {t.saveBtn}
              </button>
            </div>

          </div>
        </div>
      )}
    </div>
  );
}
