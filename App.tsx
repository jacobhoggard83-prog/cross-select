
import React, { useState, useEffect, useRef } from 'react';
import { Plus, Users, Grid, Trophy, Trash2, Edit2, Sparkles, HelpCircle, CheckCircle, Mail, Camera, User, Settings2, Database, CheckSquare, Square, ExternalLink, BookOpen, ChevronDown, ChevronUp, History, Calendar, Lock, Unlock, LogOut } from 'lucide-react';
import { Member, Team, DailyChallenge, RoundLog } from './types';
import { Button } from './components/Button';
import { generateSmartTeams, getDailyChallenge } from './services/geminiService';

const ADMIN_PASSWORD = "ChevyChaseStaff"; // Updated hardcoded password for office use

const TEST_CSV = `Alex Rivers,alex.rivers@example.com
Jordan Smith-Ventura,j.smithventura@testmail.org
Sam Lee,slee88@provider.net
Morgan Fitzgerald,morgan.fitz@example.com
Casey O'Neill,casey.oneill@domain.io
Taylor Nguyen,tnguyen_dev@company.test
Robin Lo,rlo@fastmail.com
Jamie Vargas,jamie.v@webmail.com
Skyler Patterson,skyler.patterson@example.com
Dakota Blake,dblake@sandbox.co`;

const parseTestUsers = (): Member[] => {
  return TEST_CSV.split('\n').map((line, index) => {
    const [name, email] = line.split(',');
    return {
      id: `test-${index}-${Math.random().toString(36).substr(2, 4)}`,
      name: name.trim(),
      email: email.trim().toLowerCase(),
      wins: Math.floor(Math.random() * 5),
    };
  });
};

const App: React.FC = () => {
  // Master Member list
  const [members, setMembers] = useState<Member[]>(() => {
    const saved = localStorage.getItem('crossword_members');
    if (saved) {
      const parsed = JSON.parse(saved);
      if (parsed.length > 0) return parsed;
    }
    return parseTestUsers();
  });

  // Participating members for the current generation
  const [participatingIds, setParticipatingIds] = useState<string[]>(() => {
    const saved = localStorage.getItem('crossword_participating_ids');
    return saved ? JSON.parse(saved) : members.map(m => m.id);
  });

  // Persist generated teams
  const [teams, setTeams] = useState<Team[]>(() => {
    const savedTeams = localStorage.getItem('crossword_current_teams');
    const savedDate = localStorage.getItem('crossword_last_generated_date');
    const today = new Date().toDateString();
    if (savedTeams && savedDate === today) {
      return JSON.parse(savedTeams);
    }
    return [];
  });

  // History Log
  const [history, setHistory] = useState<RoundLog[]>(() => {
    const saved = localStorage.getItem('crossword_history');
    return saved ? JSON.parse(saved) : [];
  });

  // Admin State
  const [isAdmin, setIsAdmin] = useState(() => {
    return localStorage.getItem('crossword_admin_active') === 'true';
  });
  const [showLoginModal, setShowLoginModal] = useState(false);
  const [loginInput, setLoginInput] = useState('');
  const [loginError, setLoginError] = useState(false);

  const [dailyChallenge, setDailyChallenge] = useState<DailyChallenge | null>(null);
  const [isGenerating, setIsGenerating] = useState(false);
  const [isAddingMember, setIsAddingMember] = useState(false);
  const [editingMember, setEditingMember] = useState<Member | null>(null);
  
  // Widget collapse state
  const [isParticipationOpen, setIsParticipationOpen] = useState(true);
  const [isFormationOpen, setIsFormationOpen] = useState(true);

  const [newMemberName, setNewMemberName] = useState('');
  const [newMemberEmail, setNewMemberEmail] = useState('');
  const [newMemberAvatar, setNewMemberAvatar] = useState<string | undefined>(undefined);
  
  // Generation Settings
  const [generationStrategy, setGenerationStrategy] = useState<'count' | 'size'>('count');
  const [teamCount, setTeamCount] = useState(2);
  const [playersPerTeam, setPlayersPerTeam] = useState(3);
  
  const [activeTab, setActiveTab] = useState<'dashboard' | 'members' | 'leaderboard' | 'history'>('dashboard');
  const [lastWinnerTeamId, setLastWinnerTeamId] = useState<string | null>(null);

  const fileInputRef = useRef<HTMLInputElement>(null);
  const editFileInputRef = useRef<HTMLInputElement>(null);

  useEffect(() => {
    localStorage.setItem('crossword_members', JSON.stringify(members));
  }, [members]);

  useEffect(() => {
    localStorage.setItem('crossword_participating_ids', JSON.stringify(participatingIds));
  }, [participatingIds]);

  useEffect(() => {
    localStorage.setItem('crossword_current_teams', JSON.stringify(teams));
    localStorage.setItem('crossword_last_generated_date', new Date().toDateString());
  }, [teams]);

  useEffect(() => {
    localStorage.setItem('crossword_history', JSON.stringify(history));
  }, [history]);

  useEffect(() => {
    localStorage.setItem('crossword_admin_active', isAdmin.toString());
  }, [isAdmin]);

  useEffect(() => {
    const fetchChallenge = async () => {
      try {
        const challenge = await getDailyChallenge();
        setDailyChallenge(challenge);
      } catch (error) {
        console.error("Failed to fetch challenge", error);
      }
    };
    fetchChallenge();
  }, []);

  // Sync teamCount slider with valid range (min 2 players per team, max 4)
  useEffect(() => {
    const n = participatingIds.length;
    if (n < 2) return;
    const minTeams = Math.max(1, Math.ceil(n / 4));
    const maxTeams = Math.max(1, Math.floor(n / 2));
    if (teamCount < minTeams) setTeamCount(minTeams);
    if (teamCount > maxTeams) setTeamCount(maxTeams);
  }, [participatingIds.length, teamCount]);

  const handleAdminLogin = (e: React.FormEvent) => {
    e.preventDefault();
    if (loginInput === ADMIN_PASSWORD) {
      setIsAdmin(true);
      setShowLoginModal(false);
      setLoginInput('');
      setLoginError(false);
    } else {
      setLoginError(true);
    }
  };

  const handleAdminLogout = () => {
    setIsAdmin(false);
  };

  const handleImageUpload = (e: React.ChangeEvent<HTMLInputElement>, callback: (base64: string) => void) => {
    const file = e.target.files?.[0];
    if (file) {
      const reader = new FileReader();
      reader.onloadend = () => {
        callback(reader.result as string);
      };
      reader.readAsDataURL(file);
    }
  };

  const seedTestData = () => {
    if (!isAdmin) return;
    if (confirm("This will overwrite your current list with the test users. Continue?")) {
      const testData = parseTestUsers();
      setMembers(testData);
      setParticipatingIds(testData.map(m => m.id));
      setTeams([]);
      alert("Test data seeded successfully!");
    }
  };

  const handleAddMember = (e: React.FormEvent) => {
    e.preventDefault();
    if (!newMemberName.trim() || !newMemberEmail.trim()) return;
    
    if (members.some(m => m.email.toLowerCase() === newMemberEmail.trim().toLowerCase())) {
        alert("A member with this email already exists.");
        return;
    }

    const member: Member = {
      id: Math.random().toString(36).substr(2, 9),
      name: newMemberName.trim(),
      email: newMemberEmail.trim().toLowerCase(),
      wins: 0,
      avatar: newMemberAvatar
    };
    
    setMembers(prev => [...prev, member]);
    setParticipatingIds(prev => [...prev, member.id]);
    resetAddForm();
    setIsAddingMember(false);
  };

  const resetAddForm = () => {
    setNewMemberName('');
    setNewMemberEmail('');
    setNewMemberAvatar(undefined);
  };

  const handleUpdateMember = (e: React.FormEvent) => {
    e.preventDefault();
    if (!editingMember || !editingMember.name.trim() || !editingMember.email.trim()) return;
    
    if (members.some(m => m.id !== editingMember.id && m.email.toLowerCase() === editingMember.email.trim().toLowerCase())) {
        alert("A member with this email already exists.");
        return;
    }

    const updatedMember = { 
        ...editingMember, 
        name: editingMember.name.trim(),
        email: editingMember.email.trim().toLowerCase()
    };
    
    setMembers(prev => prev.map(m => m.id === updatedMember.id ? updatedMember : m));
    
    setTeams(prev => prev.map(team => ({
      ...team,
      members: team.members.map(m => m.id === updatedMember.id ? updatedMember : m)
    })));
    
    setEditingMember(null);
  };

  const removeMember = (id: string) => {
    if (!isAdmin) {
      alert("Admin access required to delete members.");
      return;
    }
    if (confirm("Are you sure you want to remove this member?")) {
      setMembers(prev => prev.filter(m => m.id !== id));
      setParticipatingIds(prev => prev.filter(pId => pId !== id));
    }
  };

  const toggleParticipation = (id: string) => {
    setParticipatingIds(prev => 
      prev.includes(id) ? prev.filter(pId => pId !== id) : [...prev, id]
    );
  };

  const handleGenerateTeams = async () => {
    const selectedMembers = members.filter(m => participatingIds.includes(m.id));
    const n = selectedMembers.length;
    if (n < 2) {
      alert("You need at least 2 participating members to form teams!");
      return;
    }

    let finalTeamCount = teamCount;
    if (generationStrategy === 'size') {
      finalTeamCount = Math.ceil(n / playersPerTeam);
    }
    
    const minPossibleTeams = Math.ceil(n / 4);
    const maxPossibleTeams = Math.floor(n / 2);
    
    if (finalTeamCount < minPossibleTeams) finalTeamCount = minPossibleTeams;
    if (finalTeamCount > maxPossibleTeams) finalTeamCount = maxPossibleTeams;
    if (finalTeamCount < 1) finalTeamCount = 1;

    setIsGenerating(true);
    setLastWinnerTeamId(null);
    try {
      const newTeams = await generateSmartTeams(selectedMembers, finalTeamCount);
      setTeams(newTeams);
    } catch (error) {
      console.error("Team generation failed", error);
      alert("Something went wrong while generating teams. Please try again.");
    } finally {
      setIsGenerating(false);
    }
  };

  const recordWin = (teamId: string) => {
    const winningTeam = teams.find(t => t.id === teamId);
    if (!winningTeam) return;

    const winningMemberIds = winningTeam.members.map(m => m.id);
    
    setMembers(prev => prev.map(m => 
      winningMemberIds.includes(m.id) 
        ? { ...m, wins: (m.wins || 0) + 1 } 
        : m
    ));

    setLastWinnerTeamId(teamId);

    const logEntry: RoundLog = {
      id: Math.random().toString(36).substr(2, 9),
      timestamp: new Date().toLocaleString(),
      teams: [...teams],
      winnerTeamId: teamId
    };
    setHistory(prev => [logEntry, ...prev]);
    
    setTimeout(() => {
        if(confirm(`Recorded wins for members of ${winningTeam.name}! View Leaderboard?`)) {
            setActiveTab('leaderboard');
        }
    }, 100);
  };

  const sortedMembers = [...members].sort((a, b) => (b.wins || 0) - (a.wins || 0));

  const MemberAvatar = ({ member, size = 'md' }: { member: Member, size?: 'sm' | 'md' | 'lg' | 'xl' }) => {
    const sizeClasses = {
      sm: 'w-8 h-8 text-[10px]',
      md: 'w-10 h-10 text-xs',
      lg: 'w-12 h-12 text-sm',
      xl: 'w-20 h-20 text-xl'
    };

    return (
      <div className={`${sizeClasses[size]} rounded-full overflow-hidden flex-shrink-0 bg-slate-100 flex items-center justify-center border-2 border-white shadow-sm`}>
        {member.avatar ? (
          <img src={member.avatar} alt={member.name} className="w-full h-full object-cover" />
        ) : (
          <span className="font-bold text-slate-500">{member.name.charAt(0)}</span>
        )}
      </div>
    );
  };

  const calculatePreview = () => {
    const activeCount = participatingIds.length;
    if (activeCount === 0) return "Select participants first.";
    
    if (generationStrategy === 'count') {
      const avg = (activeCount / teamCount).toFixed(1);
      return `${teamCount} team${teamCount > 1 ? 's' : ''} with ~${avg} players each.`;
    } else {
      let count = Math.ceil(activeCount / playersPerTeam);
      const actualAvg = (activeCount / count).toFixed(1);
      return `${count} team${count > 1 ? 's' : ''} of ~${actualAvg} players.`;
    }
  };

  const clearHistory = () => {
    if (!isAdmin) {
      alert("Admin access required to clear logs.");
      return;
    }
    if (confirm("Clear all historical round logs? This won't affect leaderboard wins.")) {
      setHistory([]);
    }
  };

  return (
    <div className="min-h-screen flex flex-col md:flex-row bg-slate-50">
      {/* Sidebar */}
      <aside className="w-full md:w-64 bg-slate-900 text-white p-6 flex-shrink-0 flex flex-col">
        <div className="flex items-center gap-3 mb-10">
          <div className="bg-[#0064E5] p-2 rounded-lg">
            <Grid size={24} />
          </div>
          <h1 className="text-xl font-bold tracking-tight text-white leading-tight">
            Chevy Chase<br/>
            <span className="text-[#0064E5] text-sm font-medium">Crossword Tracker</span>
          </h1>
        </div>

        <nav className="space-y-2 flex-1">
          <button 
            onClick={() => setActiveTab('dashboard')}
            className={`w-full flex items-center gap-3 px-4 py-3 rounded-xl transition-all ${activeTab === 'dashboard' ? 'bg-[#0064E5] text-white' : 'text-slate-400 hover:text-white hover:bg-slate-800'}`}
          >
            <Grid size={20} />
            <span className="font-medium">Teams</span>
          </button>
          <button 
            onClick={() => setActiveTab('leaderboard')}
            className={`w-full flex items-center gap-3 px-4 py-3 rounded-xl transition-all ${activeTab === 'leaderboard' ? 'bg-[#0064E5] text-white' : 'text-slate-400 hover:text-white hover:bg-slate-800'}`}
          >
            <Trophy size={20} />
            <span className="font-medium">Leaderboard</span>
          </button>
          <button 
            onClick={() => setActiveTab('history')}
            className={`w-full flex items-center gap-3 px-4 py-3 rounded-xl transition-all ${activeTab === 'history' ? 'bg-[#0064E5] text-white' : 'text-slate-400 hover:text-white hover:bg-slate-800'}`}
          >
            <History size={20} />
            <span className="font-medium">Round Logs</span>
          </button>
          <button 
            onClick={() => setActiveTab('members')}
            className={`w-full flex items-center gap-3 px-4 py-3 rounded-xl transition-all ${activeTab === 'members' ? 'bg-[#0064E5] text-white' : 'text-slate-400 hover:text-white hover:bg-slate-800'}`}
          >
            <Users size={20} />
            <span className="font-medium">Member List</span>
          </button>
        </nav>

        <div className="mt-auto space-y-4">
          <div className="bg-slate-800 rounded-2xl p-4 border border-slate-700">
            <p className="text-xs text-slate-500 uppercase font-bold mb-2">Member Count</p>
            <div className="flex items-end gap-2">
              <span className="text-3xl font-bold">{members.length}</span>
              <span className="text-slate-400 pb-1 text-sm">Puzzlers</span>
            </div>
          </div>
          
          <button 
            onClick={isAdmin ? handleAdminLogout : () => setShowLoginModal(true)}
            className={`w-full flex items-center justify-center gap-2 px-4 py-3 rounded-xl border transition-all text-sm font-bold ${isAdmin ? 'bg-red-500/10 border-red-500/20 text-red-400 hover:bg-red-500/20' : 'bg-slate-800 border-slate-700 text-slate-400 hover:text-white hover:bg-slate-700'}`}
          >
            {isAdmin ? <><LogOut size={16} /> Logout Admin</> : <><Lock size={16} /> Admin Login</>}
          </button>
        </div>
      </aside>

      {/* Main Content */}
      <main className="flex-1 p-6 md:p-10 overflow-y-auto">
        <header className="flex flex-col md:flex-row md:items-center justify-between mb-8 gap-4">
          <div>
            <div className="flex items-center gap-2">
              <h2 className="text-3xl font-bold text-slate-900 tracking-tight">
                  {activeTab === 'dashboard' ? 'Team Delegation' : activeTab === 'leaderboard' ? 'Leaderboard' : activeTab === 'history' ? 'History Logs' : 'Member List'}
              </h2>
              {isAdmin && (
                <div className="bg-[#0064E5]/10 text-[#0064E5] px-2 py-0.5 rounded text-[10px] font-bold uppercase tracking-wider flex items-center gap-1 border border-[#0064E5]/20">
                  <Unlock size={10} /> Admin Mode
                </div>
              )}
            </div>
            {activeTab === 'dashboard' && teams.length > 0 && (
              <p className="text-sm text-slate-500 mt-1">Generated for {new Date().toLocaleDateString()}</p>
            )}
          </div>
          
          <div className="flex gap-3">
            {activeTab === 'history' && isAdmin && history.length > 0 && (
              <Button 
                variant="outline"
                onClick={clearHistory}
                className="flex items-center gap-2 border-slate-200 hover:bg-red-50 hover:text-red-600"
              >
                <Trash2 size={18} /> Clear Logs
              </Button>
            )}
            {activeTab === 'members' && isAdmin && (
              <Button 
                variant="outline"
                onClick={seedTestData}
                className="flex items-center gap-2 border-slate-200 hover:bg-slate-100"
              >
                <Database size={18} /> Seed Test Data
              </Button>
            )}
            <Button 
              variant="outline" 
              onClick={() => {
                resetAddForm();
                setIsAddingMember(true);
              }}
              className="flex items-center gap-2"
            >
              <Plus size={18} /> Add Member
            </Button>
            {activeTab === 'dashboard' && participatingIds.length >= 2 && (
              <Button 
                onClick={handleGenerateTeams}
                isLoading={isGenerating}
                className="flex items-center gap-2"
              >
                <Sparkles size={18} /> {teams.length > 0 ? 'Regenerate Teams' : 'Generate Teams'}
              </Button>
            )}
          </div>
        </header>

        {activeTab === 'dashboard' && (
          <div className="grid grid-cols-1 lg:grid-cols-3 gap-8">
            <div className="lg:col-span-2 space-y-6">
              
              {/* Participation List */}
              <div className="bg-white rounded-2xl shadow-sm border border-slate-200 overflow-hidden">
                 <div 
                   className="flex items-center justify-between p-6 cursor-pointer select-none hover:bg-slate-50 transition-colors"
                   onClick={() => setIsParticipationOpen(!isParticipationOpen)}
                 >
                    <h3 className="text-lg font-bold flex items-center gap-2 text-slate-900">
                      <Users size={20} className="text-[#0064E5]" />
                      Who's Puzzling Today?
                    </h3>
                    <div className="flex items-center gap-4">
                        <div className="flex gap-2" onClick={(e) => e.stopPropagation()}>
                           <button onClick={() => setParticipatingIds(members.map(m => m.id))} className="text-xs font-bold text-[#0064E5] hover:underline">Select All</button>
                           <span className="text-slate-300">|</span>
                           <button onClick={() => setParticipatingIds([])} className="text-xs font-bold text-[#0064E5] hover:underline">Clear</button>
                        </div>
                        {isParticipationOpen ? <ChevronUp size={20} className="text-slate-400" /> : <ChevronDown size={20} className="text-slate-400" />}
                    </div>
                 </div>
                 {isParticipationOpen && (
                   <div className="px-6 pb-6 pt-0">
                     <div className="flex flex-wrap gap-2">
                        {members.map(member => (
                           <button 
                            key={member.id}
                            onClick={() => toggleParticipation(member.id)}
                            className={`flex items-center gap-2 px-3 py-2 rounded-xl border transition-all ${participatingIds.includes(member.id) ? 'bg-slate-900 text-white border-slate-900' : 'bg-white text-slate-500 border-slate-200 hover:border-slate-300'}`}
                           >
                              {participatingIds.includes(member.id) ? <CheckSquare size={16} className="text-[#0064E5]" /> : <Square size={16} />}
                              <span className="text-sm font-medium">{member.name}</span>
                           </button>
                        ))}
                     </div>
                   </div>
                 )}
              </div>

              {/* Formation Settings */}
              <div className="bg-white rounded-2xl shadow-sm border border-slate-200 overflow-hidden">
                <div 
                  className="flex items-center justify-between p-6 cursor-pointer select-none hover:bg-slate-50 transition-colors"
                  onClick={() => setIsFormationOpen(!isFormationOpen)}
                >
                  <h3 className="text-lg font-bold flex items-center gap-2 text-slate-900">
                    <Settings2 size={20} className="text-[#0064E5]" />
                    Formation Options
                  </h3>
                  <div className="flex items-center gap-4">
                    <div className="flex bg-slate-100 p-1 rounded-xl" onClick={(e) => e.stopPropagation()}>
                      <button 
                        onClick={() => setGenerationStrategy('count')}
                        className={`px-3 py-1.5 text-xs font-bold rounded-lg transition-all ${generationStrategy === 'count' ? 'bg-white shadow-sm text-[#0064E5]' : 'text-slate-500 hover:text-slate-700'}`}
                      >
                        By Team Count
                      </button>
                      <button 
                        onClick={() => setGenerationStrategy('size')}
                        className={`px-3 py-1.5 text-xs font-bold rounded-lg transition-all ${generationStrategy === 'size' ? 'bg-white shadow-sm text-[#0064E5]' : 'text-slate-500 hover:text-slate-700'}`}
                      >
                        By Team Size
                      </button>
                    </div>
                    {isFormationOpen ? <ChevronUp size={20} className="text-slate-400" /> : <ChevronDown size={20} className="text-slate-400" />}
                  </div>
                </div>

                {isFormationOpen && (
                  <div className="px-6 pb-6 pt-0">
                    <div className="grid grid-cols-1 md:grid-cols-2 gap-8 items-end">
                      <div className="space-y-4">
                        {generationStrategy === 'count' ? (
                          <div>
                            <div className="flex justify-between mb-2">
                              <label className="text-sm font-medium text-slate-700">Number of Teams (Min 2 per team)</label>
                              <span className="text-sm font-bold text-[#0064E5]">{teamCount}</span>
                            </div>
                            <input 
                              type="range" 
                              min={Math.max(1, Math.ceil(participatingIds.length / 4))} 
                              max={Math.max(1, Math.floor(participatingIds.length / 2))} 
                              value={teamCount}
                              onChange={(e) => setTeamCount(parseInt(e.target.value))}
                              className="w-full h-2 bg-slate-200 rounded-lg appearance-none cursor-pointer accent-[#0064E5]"
                            />
                            <p className="text-[10px] text-slate-400 mt-1">Allowed range for {participatingIds.length} players (sizes 2-4).</p>
                          </div>
                        ) : (
                          <div>
                            <div className="flex justify-between mb-2">
                              <label className="text-sm font-medium text-slate-700">Players per Team (2-4)</label>
                              <span className="text-sm font-bold text-[#0064E5]">{playersPerTeam}</span>
                            </div>
                            <input 
                              type="range" 
                              min="2" 
                              max="4" 
                              value={playersPerTeam}
                              onChange={(e) => setPlayersPerTeam(parseInt(e.target.value))}
                              className="w-full h-2 bg-slate-200 rounded-lg appearance-none cursor-pointer accent-[#0064E5]"
                            />
                          </div>
                        )}
                      </div>
                      <div className="bg-slate-50 rounded-xl p-4 border border-slate-100 flex items-center gap-3">
                        <div className="p-2 bg-white rounded-lg shadow-sm">
                          <Grid size={18} className="text-[#0064E5]" />
                        </div>
                        <div>
                          <p className="text-[10px] uppercase font-bold text-slate-400 tracking-wider">Preview</p>
                          <p className="text-sm font-semibold text-slate-700">{calculatePreview()}</p>
                        </div>
                      </div>
                    </div>
                  </div>
                )}
              </div>

              {/* Team Display with Pantone colors */}
              <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
                {teams.length > 0 ? (
                  teams.map((team, idx) => (
                    <div 
                      key={team.id} 
                      className={`bg-white rounded-2xl border-2 overflow-hidden shadow-sm hover:shadow-md transition-all group flex flex-col`}
                      style={{ borderColor: team.hexColor || '#cbd5e1' }}
                    >
                      <div className="h-4" style={{ backgroundColor: team.hexColor || '#0064E5' }} />
                      <div className="p-6 flex-1 flex flex-col">
                        <div className="flex justify-between items-start mb-4">
                          <div className="max-w-full pr-2">
                            <h4 className="text-xl font-bold text-slate-900 serif break-words whitespace-normal">{team.name}</h4>
                            <p className="text-xs italic font-medium mt-1" style={{ color: team.hexColor || '#0064E5' }}>"{team.motto}"</p>
                          </div>
                          {lastWinnerTeamId === team.id && (
                            <div className="bg-green-100 text-green-700 p-1 rounded-full flex-shrink-0">
                              <CheckCircle size={20} />
                            </div>
                          )}
                        </div>
                        
                        <div className="space-y-2 mt-4 flex-1">
                          {team.members.map(member => (
                            <div key={member.id} className="flex items-center gap-3 py-2 border-b border-slate-50 last:border-0">
                                <MemberAvatar member={member} size="sm" />
                                <div className="flex flex-col min-w-0">
                                    <span className="font-medium text-slate-800 truncate">{member.name}</span>
                                    <span className="text-[10px] text-slate-400 truncate">{member.email}</span>
                                </div>
                            </div>
                          ))}
                        </div>

                        <div className="mt-6">
                          <Button 
                            variant={lastWinnerTeamId === team.id ? 'secondary' : 'primary'}
                            size="sm"
                            className="w-full gap-2"
                            style={lastWinnerTeamId !== team.id ? { backgroundColor: team.hexColor } : {}}
                            onClick={() => recordWin(team.id)}
                            disabled={lastWinnerTeamId === team.id}
                          >
                            <Trophy size={14} /> {lastWinnerTeamId === team.id ? 'Win Recorded' : 'Mark as Winner'}
                          </Button>
                        </div>
                      </div>
                    </div>
                  ))
                ) : (
                  <div className="col-span-full py-20 text-center bg-white rounded-2xl border border-dashed border-slate-300">
                    <Users size={48} className="mx-auto text-slate-300 mb-4" />
                    <h3 className="text-lg font-medium text-slate-900">No teams formed for today</h3>
                    <p className="text-slate-500 mt-1 max-w-xs mx-auto">Select participants and click "Generate Teams" to organize today's office crossword session.</p>
                  </div>
                )}
              </div>
            </div>

            <div className="space-y-6">
              <div className="bg-slate-900 text-white rounded-2xl p-6 shadow-xl relative overflow-hidden border border-slate-800">
                <Sparkles size={120} className="absolute -right-10 -bottom-10 opacity-10 rotate-12 text-[#0064E5]" />
                <div className="relative z-10">
                  <div className="flex items-center gap-2 mb-6">
                    <Grid size={20} className="text-[#0064E5]" />
                    <span className="text-sm font-bold uppercase tracking-wider">Puzzle of the Day</span>
                  </div>
                  
                  {dailyChallenge ? (
                    <div className="space-y-4">
                      <div className="bg-white/5 backdrop-blur-md rounded-xl p-4 border border-white/10">
                        <p className="text-xs font-medium text-slate-400 uppercase mb-1">{dailyChallenge.category} ({dailyChallenge.answerLength} letters)</p>
                        <p className="text-lg font-bold serif leading-tight">"{dailyChallenge.clue}"</p>
                      </div>
                      <details className="group">
                        <summary className="list-none cursor-pointer flex items-center gap-2 text-sm text-slate-400 hover:text-white transition-colors">
                          <HelpCircle size={16} />
                          <span>Show Hint</span>
                        </summary>
                        <p className="mt-2 text-sm bg-black/20 p-3 rounded-lg border border-white/5 italic">
                          {dailyChallenge.hint}
                        </p>
                      </details>
                    </div>
                  ) : (
                    <div className="animate-pulse space-y-4">
                      <div className="h-20 bg-white/5 rounded-xl" />
                      <div className="h-4 w-20 bg-white/5 rounded" />
                    </div>
                  )}
                </div>
              </div>

              {/* Resources Widget */}
              <div className="bg-slate-900 text-white p-6 rounded-2xl shadow-sm border border-slate-800">
                <h3 className="text-sm font-bold uppercase tracking-wider mb-4 text-slate-500">Resources</h3>
                <div className="flex flex-col gap-4">
                  <a href="https://www.latimes.com/games/daily-crossword" target="_blank" rel="noopener noreferrer" className="block w-full">
                    <Button variant="primary" size="sm" className="w-full flex items-center justify-between px-4 group">
                      <span className="flex items-center gap-2">
                        <Grid size={16} /> LA Times Crossword
                      </span>
                      <ExternalLink size={14} className="opacity-50 group-hover:opacity-100 transition-opacity" />
                    </Button>
                  </a>
                  
                  <div className="pt-2 border-t border-slate-800">
                    <a 
                      href="https://www.dummies.com/article/home-auto-hobbies/games/puzzles/crosswords/tips-for-solving-crossword-puzzles-191219/" 
                      target="_blank" 
                      rel="noopener noreferrer" 
                      className="text-sm text-slate-300 hover:text-[#0064E5] transition-colors flex items-center gap-2 group"
                    >
                      <div className="bg-slate-800 p-1.5 rounded-lg group-hover:bg-[#0064E5]/10 group-hover:text-[#0064E5] transition-colors">
                        <BookOpen size={16} />
                      </div>
                      <span className="font-medium underline decoration-slate-700 underline-offset-4 group-hover:decoration-[#0064E5]">How to get better at crossword puzzles</span>
                    </a>
                  </div>
                </div>
              </div>
            </div>
          </div>
        )}

        {activeTab === 'history' && (
          <div className="space-y-6">
            {history.length > 0 ? (
              history.map((log) => (
                <div key={log.id} className="bg-white rounded-2xl shadow-sm border border-slate-200 overflow-hidden">
                  <div className="bg-slate-50 p-4 border-b border-slate-200 flex flex-col sm:flex-row sm:items-center justify-between gap-2">
                    <div className="flex items-center gap-2 text-slate-600">
                      <Calendar size={18} className="text-[#0064E5]" />
                      <span className="font-bold text-sm">{log.timestamp}</span>
                    </div>
                    <div className="bg-green-100 text-green-700 px-3 py-1 rounded-full text-xs font-bold flex items-center gap-1.5">
                      <Trophy size={14} /> Winner: {log.teams.find(t => t.id === log.winnerTeamId)?.name}
                    </div>
                  </div>
                  <div className="p-6">
                    <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
                      {log.teams.map((team) => (
                        <div key={team.id} className={`p-4 rounded-xl border-2 ${log.winnerTeamId === team.id ? 'bg-green-50/30' : 'bg-white'}`} style={{ borderColor: team.hexColor || '#f1f5f9' }}>
                          <div className="flex justify-between items-start mb-2">
                            <h5 className="font-bold text-slate-900 serif text-sm break-words whitespace-normal">{team.name}</h5>
                            {log.winnerTeamId === team.id && <CheckCircle size={16} className="text-green-600" />}
                          </div>
                          <div className="flex flex-wrap gap-1 mt-2">
                            {team.members.map((m) => (
                              <span key={m.id} className="text-[10px] bg-slate-100 text-slate-600 px-2 py-0.5 rounded-md border border-slate-200">{m.name}</span>
                            ))}
                          </div>
                        </div>
                      ))}
                    </div>
                  </div>
                </div>
              ))
            ) : (
              <div className="py-20 text-center bg-white rounded-2xl border border-dashed border-slate-300">
                <History size={48} className="mx-auto text-slate-300 mb-4" />
                <h3 className="text-lg font-medium text-slate-900">No round history yet</h3>
                <p className="text-slate-500 mt-1 max-w-xs mx-auto">History is recorded whenever you mark a winner for a generated round of teams.</p>
              </div>
            )}
          </div>
        )}

        {activeTab === 'leaderboard' && (
          <div className="space-y-8">
            <div className="grid grid-cols-1 md:grid-cols-3 gap-6">
                {sortedMembers.slice(0, 3).map((member, idx) => (
                    <div key={member.id} className="bg-white p-8 rounded-3xl border border-slate-200 shadow-sm relative text-center flex flex-col items-center">
                        <div className={`absolute -top-4 w-10 h-10 rounded-full flex items-center justify-center text-white font-bold ${idx === 0 ? 'bg-[#0064E5]' : 'bg-slate-300'}`}>
                            {idx + 1}
                        </div>
                        <div className="mb-4">
                          <MemberAvatar member={member} size="xl" />
                        </div>
                        <h4 className="text-xl font-bold text-slate-900 serif truncate w-full px-2">{member.name}</h4>
                        <p className="text-slate-400 text-xs truncate w-full mb-4 px-2">{member.email}</p>
                        <div className="mt-4 bg-slate-50 px-4 py-2 rounded-xl text-[#0064E5] border border-slate-100 font-bold text-lg">
                            {member.wins || 0} Wins
                        </div>
                    </div>
                ))}
            </div>

            <div className="bg-white rounded-2xl border border-slate-200 shadow-sm overflow-hidden">
                <div className="p-6 border-b border-slate-100">
                    <h3 className="font-bold text-slate-900">Full Standings</h3>
                </div>
                <div className="divide-y divide-slate-100">
                    {sortedMembers.length > 0 ? (
                        sortedMembers.map((member, idx) => (
                            <div key={member.id} className="flex items-center justify-between px-6 py-4 hover:bg-slate-50 transition-colors">
                                <div className="flex items-center gap-4">
                                    <span className="text-slate-400 font-bold w-6">{idx + 1}</span>
                                    <MemberAvatar member={member} size="md" />
                                    <div className="flex flex-col min-w-0">
                                        <p className="font-bold text-slate-900 truncate">{member.name}</p>
                                        <p className="text-xs text-slate-400 font-medium tracking-tight truncate">{member.email}</p>
                                    </div>
                                </div>
                                <div className="text-right">
                                    <p className="text-sm font-bold text-slate-900">{member.wins || 0} Wins</p>
                                </div>
                            </div>
                        ))
                    ) : (
                        <div className="p-20 text-center text-slate-500">No data available. Record some wins first!</div>
                    )}
                </div>
            </div>
          </div>
        )}

        {activeTab === 'members' && (
          <div className="bg-white rounded-2xl border border-slate-200 shadow-sm overflow-hidden">
            <div className="p-6 border-b border-slate-100 flex justify-between items-center">
              <h3 className="font-bold text-slate-900">All Puzzlers</h3>
            </div>
            <div className="overflow-x-auto">
              <table className="w-full text-left border-collapse min-w-[600px]">
                <thead>
                  <tr className="bg-slate-50">
                    <th className="px-6 py-4 text-xs font-bold text-slate-500 uppercase">Member Details</th>
                    <th className="px-6 py-4 text-xs font-bold text-slate-500 uppercase text-center">Wins</th>
                    <th className="px-6 py-4 text-xs font-bold text-slate-500 uppercase text-right">Actions</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-slate-100">
                  {members.length > 0 ? (
                    members.map(member => (
                      <tr key={member.id} className="hover:bg-slate-50 transition-colors">
                        <td className="px-6 py-4">
                          <div className="flex items-center gap-3">
                            <MemberAvatar member={member} size="md" />
                            <div className="flex flex-col min-w-0">
                              <span className="font-semibold text-slate-800 truncate">{member.name}</span>
                              <span className="text-xs text-slate-400 font-mono truncate">{member.email}</span>
                            </div>
                          </div>
                        </td>
                        <td className="px-6 py-4 text-center">
                          <div className="inline-flex items-center gap-1.5 font-bold text-slate-700">
                              <Trophy size={14} className="text-[#0064E5]" />
                              {member.wins || 0}
                          </div>
                        </td>
                        <td className="px-6 py-4 text-right">
                          <div className="flex justify-end gap-2">
                            {isAdmin && (
                              <>
                                <button 
                                  onClick={() => setEditingMember(member)}
                                  className="p-1.5 text-slate-400 hover:text-[#0064E5] hover:bg-slate-50 rounded-lg transition-colors"
                                >
                                  <Edit2 size={16} />
                                </button>
                                <button 
                                  onClick={() => removeMember(member.id)}
                                  className="p-1.5 text-slate-400 hover:text-red-600 hover:bg-red-50 rounded-lg transition-colors"
                                >
                                  <Trash2 size={16} />
                                </button>
                              </>
                            )}
                            {!isAdmin && (
                              <span className="text-xs text-slate-300 italic">Locked</span>
                            )}
                          </div>
                        </td>
                      </tr>
                    ))
                  ) : (
                    <tr>
                      <td colSpan={3} className="px-6 py-20 text-center text-slate-500">
                        No members found.
                      </td>
                    </tr>
                  )}
                </tbody>
              </table>
            </div>
          </div>
        )}
      </main>

      {/* Admin Login Modal */}
      {showLoginModal && (
        <div className="fixed inset-0 z-[60] flex items-center justify-center p-4 bg-slate-900/80 backdrop-blur-md">
          <div className="bg-white rounded-3xl w-full max-w-sm shadow-2xl p-8 animate-in fade-in zoom-in duration-200">
            <div className="text-center mb-6">
              <div className="w-16 h-16 bg-slate-100 rounded-2xl flex items-center justify-center mx-auto mb-4">
                <Lock size={32} className="text-slate-600" />
              </div>
              <h3 className="text-2xl font-bold text-slate-900">Admin Login</h3>
              <p className="text-slate-500 text-sm mt-1">Access restricted settings</p>
            </div>
            <form onSubmit={handleAdminLogin} className="space-y-4">
              <div>
                <input 
                  autoFocus
                  required
                  type="password" 
                  value={loginInput} 
                  onChange={e => {
                    setLoginInput(e.target.value);
                    setLoginError(false);
                  }}
                  className={`w-full px-4 py-3 rounded-xl border ${loginError ? 'border-red-500 ring-2 ring-red-100' : 'border-slate-200 focus:ring-2 focus:ring-[#0064E5]'} outline-none transition-all text-center text-lg`}
                  placeholder="Password"
                />
                {loginError && <p className="text-red-500 text-xs mt-2 text-center font-bold">Incorrect password</p>}
              </div>
              <div className="flex gap-3">
                <Button variant="outline" className="flex-1" type="button" onClick={() => { setShowLoginModal(false); setLoginError(false); setLoginInput(''); }}>Cancel</Button>
                <Button className="flex-1" type="submit">Unlock</Button>
              </div>
            </form>
          </div>
        </div>
      )}

      {/* Add Member Modal */}
      {isAddingMember && (
        <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-slate-900/60 backdrop-blur-sm overflow-y-auto">
          <div className="bg-white rounded-3xl w-full max-w-md shadow-2xl overflow-hidden my-auto animate-in fade-in zoom-in duration-200">
            <div className="p-8">
              <div className="flex justify-between items-center mb-6">
                <h3 className="text-2xl font-bold text-slate-900">Add New Puzzler</h3>
                <button onClick={() => setIsAddingMember(false)} className="text-slate-400 hover:text-slate-600 p-2">
                  <Plus size={24} className="rotate-45" />
                </button>
              </div>
              <form onSubmit={handleAddMember} className="space-y-6">
                <div className="flex flex-col items-center gap-3">
                  <div 
                    onClick={() => fileInputRef.current?.click()}
                    className="relative w-24 h-24 rounded-full bg-slate-50 border-2 border-dashed border-slate-200 flex items-center justify-center cursor-pointer group hover:bg-slate-100 transition-colors overflow-hidden"
                  >
                    {newMemberAvatar ? (
                      <img src={newMemberAvatar} alt="Preview" className="w-full h-full object-cover" />
                    ) : (
                      <Camera className="text-slate-400 group-hover:text-[#0064E5]" size={32} />
                    )}
                    <div className="absolute inset-0 bg-black/40 opacity-0 group-hover:opacity-100 flex items-center justify-center transition-opacity">
                      <Plus className="text-white" size={24} />
                    </div>
                  </div>
                  <p className="text-xs text-slate-500 font-medium">Click to upload avatar</p>
                  <input 
                    ref={fileInputRef}
                    type="file" 
                    accept="image/*" 
                    className="hidden" 
                    onChange={(e) => handleImageUpload(e, setNewMemberAvatar)}
                  />
                </div>

                <div className="space-y-4">
                  <div>
                    <label className="block text-sm font-semibold text-slate-700 mb-1">Full Name</label>
                    <input 
                      autoFocus
                      required
                      type="text" 
                      value={newMemberName} 
                      onChange={e => setNewMemberName(e.target.value)}
                      className="w-full px-4 py-3 rounded-xl border border-slate-200 focus:ring-2 focus:ring-[#0064E5] focus:border-[#0064E5] outline-none transition-all"
                      placeholder="e.g. Jane Doe"
                    />
                  </div>
                  <div>
                    <label className="block text-sm font-semibold text-slate-700 mb-1">Email (Unique ID)</label>
                    <div className="relative">
                      <Mail size={16} className="absolute left-3 top-3.5 text-slate-400" />
                      <input 
                        required
                        type="email" 
                        value={newMemberEmail} 
                        onChange={e => setNewMemberEmail(e.target.value)}
                        className="w-full pl-10 pr-4 py-3 rounded-xl border border-slate-200 focus:ring-2 focus:ring-[#0064E5] outline-none transition-all"
                        placeholder="jane@office.com"
                      />
                    </div>
                  </div>
                </div>

                <div className="pt-2 flex gap-3">
                  <Button variant="outline" className="flex-1" type="button" onClick={() => setIsAddingMember(false)}>Cancel</Button>
                  <Button className="flex-1" type="submit">Add to Crew</Button>
                </div>
              </form>
            </div>
          </div>
        </div>
      )}

      {/* Edit Member Modal */}
      {editingMember && (
        <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-slate-900/60 backdrop-blur-sm overflow-y-auto">
          <div className="bg-white rounded-3xl w-full max-w-md shadow-2xl overflow-hidden my-auto animate-in fade-in zoom-in duration-200">
            <div className="p-8">
              <div className="flex justify-between items-center mb-6">
                <h3 className="text-2xl font-bold text-slate-900">Edit Puzzler</h3>
                <button onClick={() => setEditingMember(null)} className="text-slate-400 hover:text-slate-600 p-2">
                  <Plus size={24} className="rotate-45" />
                </button>
              </div>
              <form onSubmit={handleUpdateMember} className="space-y-6">
                <div className="flex flex-col items-center gap-3">
                  <div 
                    onClick={() => editFileInputRef.current?.click()}
                    className="relative w-24 h-24 rounded-full bg-slate-50 border-2 border-dashed border-slate-200 flex items-center justify-center cursor-pointer group hover:bg-slate-100 transition-colors overflow-hidden"
                  >
                    {editingMember.avatar ? (
                      <img src={editingMember.avatar} alt="Preview" className="w-full h-full object-cover" />
                    ) : (
                      <Camera className="text-slate-400 group-hover:text-[#0064E5]" size={32} />
                    )}
                    <div className="absolute inset-0 bg-black/40 opacity-0 group-hover:opacity-100 flex items-center justify-center transition-opacity">
                      <Plus className="text-white" size={24} />
                    </div>
                  </div>
                  <p className="text-xs text-slate-500 font-medium">Click to change avatar</p>
                  <input 
                    ref={editFileInputRef}
                    type="file" 
                    accept="image/*" 
                    className="hidden" 
                    onChange={(e) => handleImageUpload(e, (base64) => setEditingMember({...editingMember, avatar: base64}))}
                  />
                </div>

                <div className="space-y-4">
                  <div>
                    <label className="block text-sm font-semibold text-slate-700 mb-1">Full Name</label>
                    <input 
                      autoFocus
                      required
                      type="text" 
                      value={editingMember.name} 
                      onChange={e => setEditingMember({...editingMember, name: e.target.value})}
                      className="w-full px-4 py-3 rounded-xl border border-slate-200 focus:ring-2 focus:ring-[#0064E5] focus:border-[#0064E5] outline-none transition-all"
                      placeholder="e.g. Jane Doe"
                    />
                  </div>
                  <div>
                    <label className="block text-sm font-semibold text-slate-700 mb-1">Email</label>
                    <div className="relative">
                      <Mail size={16} className="absolute left-3 top-3.5 text-slate-400" />
                      <input 
                        required
                        type="email" 
                        value={editingMember.email} 
                        onChange={e => setEditingMember({...editingMember, email: e.target.value})}
                        className="w-full pl-10 pr-4 py-3 rounded-xl border border-slate-200 focus:ring-2 focus:ring-[#0064E5] outline-none transition-all"
                        placeholder="jane@office.com"
                      />
                    </div>
                  </div>
                </div>

                <div className="pt-2 flex gap-3">
                  <Button variant="outline" className="flex-1" type="button" onClick={() => setEditingMember(null)}>Cancel</Button>
                  <Button className="flex-1" type="submit">Save Changes</Button>
                </div>
              </form>
            </div>
          </div>
        </div>
      )}
    </div>
  );
};

export default App;
