import React, { useState, useEffect, useCallback, useMemo, useRef } from 'react';
import Header from './components/Header';
import DeviceGrid from './components/DeviceGrid';
import DeviceDetailView from './components/DeviceDetailView';
import BookListView from './components/BookListView';
import Loader from './components/Loader';
import ErrorDisplay from './components/ErrorDisplay';
import { getDeviceCategories, getDeviceDetails, getScientificBooks, getScientificBookDetails, getGlobalArticles, getConferencesAndExhibitions } from './services/geminiService';
import { useLanguage, useTheme } from './contexts';
import type { DeviceCategory, Device, DeviceDetails, Book, BookDetails, Article, Conference, Lecture } from './types';
import { SearchIcon, AcademicCapIcon, ChevronLeftIcon, ChevronRightIcon, LightBulbIcon, BeakerIcon, CpuChipIcon, ComputerDesktopIcon, GlobeAltIcon, BriefcaseIcon, UsersIcon, StethoscopeIcon } from './components/IconComponents';
import CategoryGrid from './components/CategoryGrid';
import BookDetailView from './components/BookDetailView';
import ArticleListView from './components/ArticleListView';
import ConferenceListView from './components/ConferenceListView';
import LectureStagesView from './components/LectureStagesView';
import LectureListView from './components/LectureListView';
import ProjectIdeasView from './components/ProjectIdeasView';
import ProjectIdeasList from './components/ProjectIdeasList';
import ContactAndPublishView from './components/ContactAndPublishView';
import InformationSection from './components/InformationSection';
import StudentHouseView from './components/StudentHouseView';

type View = 'list' | 'details' | 'books' | 'bookDetails' | 'articles' | 'conferences' | 'studentHouse' | 'universityDepartments' | 'lecturesStages' | 'lecturesList' | 'information' | 'projectIdeas' | 'projectIdeasList' | 'contactAndPublish';

interface BilingualDevice {
    imageUrl: string;
    name_ar: string;
    categoryName_ar: string;
    name_en: string;
    categoryName_en: string;
}

interface BilingualBook {
    title_ar: string;
    author_ar: string;
    description_ar: string;
    title_en: string;
    author_en: string;
    description_en: string;
}

const App: React.FC = () => {
  const { language, t } = useLanguage();
  const { theme } = useTheme();

  const [view, setView] = useState<View>('list');
  const [isLoading, setIsLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);

  const [categories, setCategories] = useState<DeviceCategory[]>([]);
  const [allDevices, setAllDevices] = useState<Device[]>([]);
  const [bilingualDevices, setBilingualDevices] = useState<BilingualDevice[]>([]);
  const [activeFilter, setActiveFilter] = useState<string>('all');
  const [searchQuery, setSearchQuery] = useState('');
  
  const [selectedDevice, setSelectedDevice] = useState<Device | null>(null);
  const [deviceDetails, setDeviceDetails] = useState<DeviceDetails | null>(null);
  
  const [books, setBooks] = useState<Book[]>([]);
  const [selectedBook, setSelectedBook] = useState<Book | null>(null);
  const [bookDetails, setBookDetails] = useState<BookDetails | null>(null);
  const [bilingualBooks, setBilingualBooks] = useState<BilingualBook[]>([]);

  const [articles, setArticles] = useState<Article[]>([]);
  const [conferences, setConferences] = useState<Conference[]>([]);
  
  const [selectedUniversity, setSelectedUniversity] = useState<string | null>(null);
  const [selectedStage, setSelectedStage] = useState<'first' | 'second' | 'third' | 'fourth' | null>(null);
  
  const [listScrollPosition, setListScrollPosition] = useState(0);

  useEffect(() => {
    const fetchAndCombineData = async () => {
        try {
            const [arData, enData] = await Promise.all([
                getDeviceCategories('ar'),
                getDeviceCategories('en')
            ]);

            const enDevicesMap = new Map<string, {name: string, categoryName: string}>();
            enData.forEach(cat => {
                cat.devices.forEach(dev => {
                    enDevicesMap.set(dev.imageUrl, { name: dev.name, categoryName: cat.name });
                });
            });

            const combined: BilingualDevice[] = [];
            arData.forEach(arCat => {
                arCat.devices.forEach(arDev => {
                    const enDev = enDevicesMap.get(arDev.imageUrl);
                    if (enDev) {
                        combined.push({
                            imageUrl: arDev.imageUrl,
                            name_ar: arDev.name,
                            categoryName_ar: arCat.name,
                            name_en: enDev.name,
                            categoryName_en: enDev.categoryName,
                        });
                    }
                });
            });
            
            setBilingualDevices(combined);
        } catch (err) {
            console.error("Failed to fetch bilingual device data for search:", err);
        }
    };
    fetchAndCombineData();
  }, []);

  useEffect(() => {
    const fetchBilingualBooks = async () => {
        try {
            const [arBooks, enBooks] = await Promise.all([
                getScientificBooks('ar'),
                getScientificBooks('en')
            ]);

            if (arBooks.length === enBooks.length) {
                const combined: BilingualBook[] = arBooks.map((arBook, index) => {
                    const enBook = enBooks[index];
                    return {
                        title_ar: arBook.title,
                        author_ar: arBook.author,
                        description_ar: arBook.description,
                        title_en: enBook.title,
                        author_en: enBook.author,
                        description_en: enBook.description,
                    };
                });
                setBilingualBooks(combined);
            }
        } catch (err) {
            console.error("Failed to fetch bilingual book data:", err);
        }
    };
    fetchBilingualBooks();
  }, []);

  const fetchData = useCallback(async () => {
    setIsLoading(true);
    setError(null);
    try {
      const data = await getDeviceCategories(language);
      
      const forbiddenKeywords = [
        'المختبر', 'laboratory', 
        'الأسنان', 'dentistry', 'مراقبة', 'monitoring', 
        'جراحية', 'surgical', 'غرسات', 'implants', 
        'تصوير', 'imaging', 'منزلية', 'home healthcare', 
        'تعقيم', 'sterilization', 'دعم الحياة', 'life support',
        'غرف العمليات', 'operating room', 'نقل', 'transport'
      ];

      const filteredData = data.filter(category => 
        !forbiddenKeywords.some(keyword => 
          category.name.toLowerCase().includes(keyword.toLowerCase())
        )
      );

      setCategories(filteredData);
      const flattenedDevices = filteredData.flatMap(category => 
        category.devices.map(device => ({
          name: device.name,
          categoryName: category.name,
          imageUrl: device.imageUrl
        }))
      );
      setAllDevices(flattenedDevices);
    } catch (err) {
      setError(t('errorMessage'));
    } finally {
      setIsLoading(false);
    }
  }, [language, t]);

  const fetchDetails = useCallback(async (deviceName: string) => {
    setView('details');
    setIsLoading(true);
    setError(null);
    setDeviceDetails(null);
    try {
        window.scrollTo(0, 0);
        const data = await getDeviceDetails(deviceName, language);
        setDeviceDetails(data);
    } catch (err) {
        setError(t('errorMessage'));
    } finally {
        setIsLoading(false);
    }
  }, [language, t]);

  const fetchBooks = useCallback(async () => {
    setView('books');
    setIsLoading(true);
    setError(null);
    setBooks([]);
    try {
        window.scrollTo(0, 0);
        const data = await getScientificBooks(language);
        setBooks(data);
    } catch (err) {
        setError(t('errorMessage'));
    } finally {
        setIsLoading(false);
    }
  }, [language, t]);

  const fetchBookDetails = useCallback(async (book: Book) => {
    setView('bookDetails');
    setIsLoading(true);
    setError(null);
    setBookDetails(null);
    try {
        window.scrollTo(0, 0);
        const data = await getScientificBookDetails(book, language);
        setBookDetails(data);
    } catch (err) {
        setError(t('errorMessage'));
    } finally {
        setIsLoading(false);
    }
  }, [language, t]);

  const fetchArticles = useCallback(async () => {
    setView('articles');
    setIsLoading(true);
    setError(null);
    setArticles([]);
    try {
        window.scrollTo(0, 0);
        const data = await getGlobalArticles(language);
        setArticles(data);
    } catch (err) {
        setError(t('errorMessage'));
    } finally {
        setIsLoading(false);
    }
  }, [language, t]);

  const fetchConferences = useCallback(async () => {
    setView('conferences');
    setIsLoading(true);
    setError(null);
    setConferences([]);
    try {
        window.scrollTo(0, 0);
        const data = await getConferencesAndExhibitions(language);
        setConferences(data);
    } catch (err) {
        setError(t('errorMessage'));
    } finally {
        setIsLoading(false);
    }
    }, [language, t]);
    
  useEffect(() => {
    fetchData();
  }, [fetchData]);

  const prevLangRef = useRef(language);
  useEffect(() => {
    if (prevLangRef.current !== language) {
        const prevLang = prevLangRef.current;
        switch (view) {
            case 'details':
                if (selectedDevice && bilingualDevices.length > 0) {
                    const bilingualMatch = bilingualDevices.find(d => d.imageUrl === selectedDevice.imageUrl);
                    if (bilingualMatch) {
                        const newDeviceName = language === 'ar' ? bilingualMatch.name_ar : bilingualMatch.name_en;
                        const newCategoryName = language === 'ar' ? bilingualMatch.categoryName_ar : bilingualMatch.categoryName_en;
                        
                        setSelectedDevice(prev => prev ? { ...prev, name: newDeviceName, categoryName: newCategoryName } : null);
                        fetchDetails(newDeviceName);
                    } else { setView('list'); }
                }
                break;
            case 'books':
                fetchBooks();
                break;
            case 'bookDetails':
                if (selectedBook && bilingualBooks.length > 0) {
                    const bilingualMatch = bilingualBooks.find(b => 
                        prevLang === 'ar' ? b.title_ar === selectedBook.title : b.title_en === selectedBook.title
                    );

                    if (bilingualMatch) {
                        const newBook: Book = {
                            title: language === 'ar' ? bilingualMatch.title_ar : bilingualMatch.title_en,
                            author: language === 'ar' ? bilingualMatch.author_ar : bilingualMatch.author_en,
                            description: language === 'ar' ? bilingualMatch.description_ar : bilingualMatch.description_en,
                        };
                        setSelectedBook(newBook);
                        fetchBookDetails(newBook);
                    } else {
                        setView('books');
                        fetchBooks();
                    }
                } else {
                     setView('books');
                     fetchBooks();
                }
                break;
            case 'articles':
                fetchArticles();
                break;
            case 'conferences':
                fetchConferences();
                break;
            default: break;
        }
    }
    prevLangRef.current = language;
  }, [language, view, selectedDevice, selectedBook, bilingualDevices, bilingualBooks, fetchDetails, fetchBookDetails, fetchBooks, fetchArticles, fetchConferences]);

  useEffect(() => {
    if (view === 'list') {
      setTimeout(() => window.scrollTo(0, listScrollPosition), 0);
    }
  }, [view, listScrollPosition]);

  const handleDeviceSelect = (device: Device) => {
    setListScrollPosition(window.scrollY);
    setSelectedDevice(device);
    fetchDetails(device.name);
  };
  
  const handleBookSelect = (book: Book) => {
    setSelectedBook(book);
    fetchBookDetails(book);
  };
  
  const handleUniversitySelect = (universityName: string) => {
    window.scrollTo(0, 0);
    setSelectedUniversity(universityName);
    setView('universityDepartments');
  };
  
  const handleStageSelect = (stage: 'first' | 'second' | 'third' | 'fourth') => {
    window.scrollTo(0, 0);
    setSelectedStage(stage);
    setView('lecturesList');
  };

  const handleGoBack = () => {
      if (view === 'projectIdeasList' || view === 'contactAndPublish') {
        setView('projectIdeas');
      } else if (view === 'projectIdeas') {
        setView('studentHouse');
      } else if (view === 'lecturesList') {
        setView('lecturesStages');
        setSelectedStage(null);
      } else if (view === 'lecturesStages') {
        setView('universityDepartments');
      } else if (view === 'universityDepartments') {
        setView('studentHouse');
        setSelectedUniversity(null);
      } else if (view === 'bookDetails') {
          setView('books');
          setSelectedBook(null);
          setBookDetails(null);
      } else if (view === 'articles' || view === 'conferences' || view === 'studentHouse' || view === 'information') {
          setView('list');
          setArticles([]);
          setConferences([]);
      }
      else {
          setView('list');
          setSelectedDevice(null);
          setDeviceDetails(null);
          setBooks([]);
      }
  };
  
  const handleCategorySelect = (category: string) => {
    setListScrollPosition(window.scrollY);
    if (category === 'scientificBooks') {
      fetchBooks();
    } else if (category === 'globalArticles') {
      fetchArticles();
    } else if (category === 'conferencesAndExhibitions') {
      fetchConferences();
    } else if (category === 'studentHouse') {
      window.scrollTo(0, 0);
      setView('studentHouse');
    } else if (category === 'information') {
      window.scrollTo(0, 0);
      setView('information');
    }
  };
  
  const handleProjectCategorySelect = (category: 'list' | 'contact') => {
    window.scrollTo(0, 0);
    if (category === 'list') {
      setView('projectIdeasList');
    } else {
      setView('contactAndPublish');
    }
  };

  const handleRetry = () => {
    if (view === 'bookDetails' && selectedBook) {
      fetchBookDetails(selectedBook);
    } else if (view === 'books') {
      fetchBooks();
    } else if (view === 'articles') {
        fetchArticles();
    } else if (view === 'conferences') {
        fetchConferences();
    } else if (view === 'details' && selectedDevice) {
        fetchDetails(selectedDevice.name);
    } else {
      fetchData();
    }
  };

  const getLoadingMessage = () => {
    if (view === 'bookDetails' && selectedBook) return t('loadingBookDetails', { title: selectedBook.title });
    if (view === 'details' && selectedDevice) return t('loadingDetails', { device: selectedDevice.name });
    if (view === 'books') return t('loadingBooks');
    if (view === 'articles') return t('loadingArticles');
    if (view === 'conferences') return t('loadingConferences');
    return t('loadingCategories');
  };
  
  const filteredDevices = useMemo(() => {
    const categoryFiltered = activeFilter === 'all'
      ? allDevices
      : allDevices.filter(device => device.categoryName === activeFilter);

    const trimmedQuery = searchQuery.trim();
    if (!trimmedQuery) {
      return categoryFiltered;
    }

    const lowerCaseQuery = trimmedQuery.toLowerCase();

    if (bilingualDevices.length > 0) {
      const matchingImageUrls = new Set(
        bilingualDevices
          .filter(d =>
            d.name_ar.toLowerCase().includes(lowerCaseQuery) ||
            d.name_en.toLowerCase().includes(lowerCaseQuery)
          )
          .map(d => d.imageUrl)
      );
      return categoryFiltered.filter(d => matchingImageUrls.has(d.imageUrl));
    }

    return categoryFiltered.filter(device =>
      device.name.toLowerCase().includes(lowerCaseQuery)
    );
}, [allDevices, activeFilter, searchQuery, bilingualDevices]);

const allLectures: Lecture[] = useMemo(() => [
    { 
        stage: 'second', 
        title: t('lecture_s2_1_title'), 
        description: t('lecture_s2_1_desc'), 
        fileName: 'intro_biomed_inst.pdf',
        content_en: "This lecture provides a comprehensive introduction to Biomedical Instrumentation. It covers the definition, the fundamental components of a generalized system (measurand, sensor, signal conditioning, display, etc.) with a block diagram, and the different types of instrumentation systems such as direct/indirect, invasive/non-invasive, and contact/remote."
    },
    { 
        stage: 'second', 
        title: t('lecture_s2_2_title'), 
        description: t('lecture_s2_2_desc'), 
        fileName: 'lab_medical_devices.pdf',
        content_en: "This lecture defines medical instrumentation as the use of technology to measure, record, and analyze biological signals for medical purposes. It covers the wide range of applications across medicine, including diagnostic, monitoring, therapeutic, and clinical laboratory uses. The lecture also outlines the key functions of these instruments, such as signal measurement, diagnosis through data analysis, and therapeutic intervention."
    },
    { 
        stage: 'second', 
        title: t('lecture_s2_3_title'), 
        description: t('lecture_s2_3_desc'), 
        fileName: 'classification_medical_instruments.pdf',
        content_en: "This lecture provides a comprehensive classification of medical instruments. It details several key categories, including: Diagnostic Instruments used to identify diseases (e.g., stethoscopes, ECGs); Surgical Instruments for procedures; Therapeutic Instruments for treatment (e.g., nebulizers, pacemakers); Monitoring Instruments for vital signs; Laboratory Instruments for sample analysis; and General Purpose Instruments like syringes and catheters."
    },
    { 
        stage: 'second', 
        title: t('lecture_s2_4_title'), 
        description: t('lecture_s2_4_desc'), 
        fileName: 'patient_safety.pdf',
        content_en: "This lecture covers the critical topic of Patient Safety. It defines the concept and explores key areas including error prevention and management, common types of medical errors (diagnostic, medication, surgical), and the establishment of safe practices like checklists and infection control. The role of patient-centered care, technological solutions such as EHRs, and global improvement initiatives are also discussed."
    },
    { 
        stage: 'second', 
        title: t('lecture_s2_5_title'), 
        description: t('lecture_s2_5_desc'), 
        fileName: 'hospital_design.pdf',
        content_en: "This lecture covers the fundamental principles of hospital design. Key topics include functional zoning to improve workflow, enhancing the patient experience through a healing environment, and critical systems like infection control and emergency preparedness. It also details the essential electrical, plumbing, and fire safety systems required in a modern hospital."
    },
    { 
        stage: 'second', 
        title: t('lecture_s2_6_title'), 
        description: t('lecture_s2_6_desc'), 
        fileName: 'operating_room_design.pdf',
        content_en: "This lecture details the principles of Operating Room (OR) design. It covers crucial aspects such as infection control through airflow management, workflow efficiency, and safety protocols. Essential features like layout, lighting, and ventilation systems are discussed, along with modern considerations like technological integration and noise control. The lecture also touches on future trends, including hybrid ORs and robotic surgery setups."
    },
    { 
        stage: 'second', 
        title: t('lecture_s2_7_title'), 
        description: t('lecture_s2_7_desc'), 
        fileName: 'spectrophotometer.pdf',
        content_en: "This lecture covers the Spectrophotometer. It explains its definition as an instrument that measures light absorption, its working principle based on Beer-Lambert's Law, its main components (light source, monochromator, cuvette, detector), and the basic procedure for its use, including calibration and sample measurement."
    },
    { 
        stage: 'third', 
        title: t('lecture_s3_1_title'), 
        description: t('lecture_s3_1_desc'), 
        fileName: 'therapeutic_devices_ventilators.pdf',
        content_en: 'This lecture provides an in-depth look at mechanical ventilators. We will cover the different modes of ventilation, key parameters (like tidal volume, pressure, and flow), and the common alarms and troubleshooting procedures associated with their use in clinical settings.'
    },
    { 
        stage: 'third', 
        title: t('lecture_s3_2_title'), 
        description: t('lecture_s3_2_desc'), 
        fileName: 'therapeutic_devices_defibrillators.pdf',
        content_en: 'A detailed examination of defibrillators and pacemakers. This session explains the electrophysiology of cardiac arrhythmias, the principles of defibrillation, and the technology behind both external and implantable cardiac devices.'
    },
    { 
        stage: 'fourth', 
        title: t('lecture_s4_1_title'), 
        description: t('lecture_s4_1_desc'), 
        fileName: 'rehabilitation_engineering.pdf',
        content_en: 'This lecture explores the field of rehabilitation engineering. We will discuss the design and application of devices that assist individuals with disabilities, including prosthetic limbs, orthotics, TENS units for pain management, and advanced mobility aids.'
    },
    { 
        stage: 'fourth', 
        title: t('lecture_s4_2_title'), 
        description: t('lecture_s4_2_desc'), 
        fileName: 'advanced_surgical_robotics.pdf',
        content_en: 'An introduction to the cutting-edge field of surgical robotics. This lecture focuses on systems like the da Vinci Surgical System, covering its components, degrees of freedom, and its impact on minimally invasive surgery. We will also touch on future trends in medical robotics.'
    },
    { 
        stage: 'fourth', 
        title: t('lecture_s4_3_title'), 
        description: t('lecture_s4_3_desc'), 
        fileName: 'advanced_imaging.pdf',
        content_en: 'This lecture covers advanced medical imaging modalities beyond conventional X-ray and Ultrasound. It explores the principles, applications, and recent advancements in technologies like PET-CT, SPECT, and functional MRI (fMRI), focusing on their role in modern diagnostics and research.'
    },
], [t]);


  const renderContent = () => {
    if (isLoading && allDevices.length === 0 && books.length === 0 && !bookDetails && articles.length === 0 && conferences.length === 0) {
      return <Loader message={getLoadingMessage()} />;
    }
    if (error) {
      return <ErrorDisplay message={error} onRetry={handleRetry} />;
    }

    if (view === 'details') {
        return isLoading ? <Loader message={getLoadingMessage()} /> : 
               (deviceDetails && selectedDevice) && <DeviceDetailView details={deviceDetails} imageUrl={selectedDevice.imageUrl} onBack={handleGoBack} />;
    }
    
    if (view === 'bookDetails') {
        return isLoading ? <Loader message={getLoadingMessage()} /> : 
               bookDetails && <BookDetailView details={bookDetails} onBack={handleGoBack} />;
    }

    if (view === 'books') {
      return isLoading ? <Loader message={getLoadingMessage()} /> :
             <BookListView books={books} onBack={handleGoBack} onBookSelect={handleBookSelect} />;
    }

    if (view === 'articles') {
        return isLoading ? <Loader message={getLoadingMessage()} /> :
               <ArticleListView articles={articles} onBack={handleGoBack} />;
    }

    if (view === 'conferences') {
        return isLoading ? <Loader message={getLoadingMessage()} /> :
               <ConferenceListView conferences={conferences} onBack={handleGoBack} />;
    }
    
    if (view === 'universityDepartments') {
        const BackIcon = language === 'ar' ? ChevronRightIcon : ChevronLeftIcon;

        return (
            <div className="animate-fade-in max-w-4xl mx-auto">
                <div className="mb-8">
                    <button onClick={handleGoBack} className="flex items-center text-sm font-semibold text-teal-600 dark:text-teal-400 hover:text-teal-800 dark:hover:text-teal-300 transition-colors">
                        <BackIcon className="w-5 h-5 ltr:mr-2 rtl:ml-2" />
                        {t('backToList')}
                    </button>
                </div>
                <div className="text-center mb-10">
                    <h2 className="text-3xl md:text-4xl font-bold text-gray-900 dark:text-gray-100">{t('universityDepartmentsTitle')}</h2>
                     <p className="mt-2 text-lg text-gray-600 dark:text-gray-400">{selectedUniversity}</p>
                </div>
                <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
                    {/* Medical Devices Engineering */}
                    <button
                        onClick={() => setView('lecturesStages')}
                        className="group flex flex-col items-center justify-center text-center p-6 bg-white dark:bg-gray-800 rounded-xl shadow-sm hover:shadow-lg dark:hover:shadow-teal-500/10 border dark:border-gray-700 hover:border-teal-500/30 transform hover:-translate-y-1 transition-all duration-300"
                    >
                        <div className="mb-4 p-4 bg-teal-100 dark:bg-teal-900/50 rounded-full">
                            <CpuChipIcon className="h-10 w-10 text-teal-600 dark:text-teal-400" />
                        </div>
                        <h3 className="font-bold text-xl text-gray-800 dark:text-gray-200 group-hover:text-teal-600 dark:group-hover:text-teal-400 transition-colors">
                            {t('medicalDevicesEngineering')}
                        </h3>
                    </button>
                    {/* Biomedical Engineering */}
                    <div
                        className="group flex flex-col items-center justify-center text-center p-6 bg-gray-50 dark:bg-gray-800/50 rounded-xl border dark:border-gray-700/50 opacity-60 cursor-not-allowed"
                    >
                        <div className="mb-4 p-4 bg-gray-200 dark:bg-gray-700/50 rounded-full">
                            <BeakerIcon className="h-10 w-10 text-gray-500 dark:text-gray-400" />
                        </div>
                        <h3 className="font-bold text-xl text-gray-500 dark:text-gray-400">
                            {t('biomedicalEngineering')}
                        </h3>
                        <p className="text-sm text-gray-400 dark:text-gray-500 mt-1">{t('comingSoon')}</p>
                    </div>
                </div>
            </div>
        )
    }

    if (view === 'lecturesStages') {
        return <LectureStagesView onBack={handleGoBack} onStageSelect={handleStageSelect} />;
    }

    if (view === 'lecturesList') {
        const lecturesForStage = allLectures.filter(l => l.stage === selectedStage);
        return <LectureListView lectures={lecturesForStage} onBack={handleGoBack} stage={selectedStage} />;
    }

    if (view === 'projectIdeas') {
      return <ProjectIdeasView onBack={handleGoBack} onSelectCategory={handleProjectCategorySelect} />;
    }

    if (view === 'projectIdeasList') {
      return <ProjectIdeasList onBack={handleGoBack} />;
    }

    if (view === 'contactAndPublish') {
      return <ContactAndPublishView onBack={handleGoBack} />;
    }


    if (view === 'studentHouse') {
      const universities = [
        { name: t('universityName1'), description: t('universityLecturesDescription'), available: true },
        { name: t('universityName2'), description: t('comingSoon'), available: false },
        { name: t('universityName3'), description: t('comingSoon'), available: false },
        { name: t('universityName4'), description: t('comingSoon'), available: false },
        { name: t('universityName5'), description: t('comingSoon'), available: false },
        { name: t('universityName6'), description: t('comingSoon'), available: false },
        { name: t('universityName7'), description: t('comingSoon'), available: false },
      ];

      return (
        <StudentHouseView
          onBack={handleGoBack}
          onSelectProjectCategory={handleProjectCategorySelect}
          onSelectUniversity={handleUniversitySelect}
          universities={universities}
        />
      );
    }
    
    if (view === 'information') {
      return <InformationSection onBack={handleGoBack} />;
    }

    return (
        <div className="relative isolate overflow-hidden">
            <div className="pointer-events-none absolute inset-0 -z-10">
                <div className="absolute inset-0 bg-gradient-to-br from-teal-50 via-white to-cyan-50 dark:from-gray-950 dark:via-gray-900 dark:to-slate-900" />
                <div className="absolute -top-24 ltr:-right-16 rtl:-left-16 h-96 w-96 rounded-full bg-teal-400/20 blur-3xl dark:bg-teal-500/10 animate-pulse" />
                <div className="absolute -bottom-24 ltr:-left-10 rtl:-right-10 h-96 w-96 rounded-full bg-cyan-400/20 blur-3xl dark:bg-cyan-500/10 animate-pulse" style={{ animationDelay: '1s' }} />
            </div>

            <section className="relative overflow-hidden rounded-3xl border border-teal-100/40 dark:border-teal-500/10 bg-gradient-to-br from-white via-teal-50/60 to-cyan-100/30 dark:from-gray-900 dark:via-teal-900/20 dark:to-slate-900/40 p-8 sm:p-12 mb-16 shadow-xl shadow-teal-500/10">
                <div className="absolute inset-0 opacity-30">
                    <div className="absolute inset-0 bg-[radial-gradient(circle_at_top,_rgba(45,212,191,0.25),_transparent_55%)]" />
                </div>
                <div className="relative flex flex-col items-center text-center gap-6">
                    <div className="relative flex items-center justify-center">
                        <div className="absolute inset-0 rounded-full bg-teal-400/20 blur-2xl animate-pulse" />
                        <div className="relative flex h-20 w-20 items-center justify-center rounded-full bg-white/70 dark:bg-slate-950/60 border border-white/60 dark:border-teal-500/30 shadow-lg shadow-teal-500/30 overflow-hidden">
                            <img 
                                src="/img/icon.png" 
                                alt={t('appTitle')} 
                                className="h-full w-full object-contain p-2"
                            />
                        </div>
                    </div>
                    <div className="space-y-4">
                        <h1 
                            className="text-4xl md:text-6xl font-bold tracking-normal leading-tight"
                            style={{ 
                                fontFeatureSettings: '"liga" 1, "calt" 1, "kern" 1',
                                textRendering: 'optimizeLegibility',
                                WebkitFontSmoothing: 'antialiased',
                                MozOsxFontSmoothing: 'grayscale',
                                letterSpacing: '0.01em',
                                lineHeight: '1.2'
                            }}
                        >
                            <span 
                                className={theme === 'dark' ? 'text-teal-400' : 'text-teal-600'}
                                style={{ 
                                    color: theme === 'dark' ? 'rgb(94 234 212)' : 'rgb(13 148 136)',
                                    background: theme === 'dark' 
                                        ? 'linear-gradient(to right, rgb(94 234 212), rgb(103 232 249), rgb(94 234 212))'
                                        : 'linear-gradient(to right, rgb(13 148 136), rgb(8 145 178), rgb(13 148 136))',
                                    WebkitBackgroundClip: 'text',
                                    backgroundClip: 'text',
                                    WebkitTextFillColor: 'transparent',
                                    display: 'inline-block'
                                }}
                            >
                                {t('appTitle')}
                            </span>
                        </h1>
                        <p className="text-lg md:text-xl text-gray-600 dark:text-gray-300 max-w-3xl mx-auto leading-relaxed">
                            {t('appSubtitle')}
                        </p>
                    </div>
                </div>
            </section>
            
            <div className="mb-16">
                <CategoryGrid onCategorySelect={handleCategorySelect} />
            </div>
            
            <section className="mb-12">
                <div className="max-w-3xl mx-auto">
                    <label htmlFor="device-search" className="sr-only">{t('searchPlaceholder')}</label>
                    <div className="relative group">
                        <div className="absolute inset-y-0 ltr:left-0 rtl:right-0 flex items-center ltr:pl-5 rtl:pr-5 pointer-events-none">
                            <SearchIcon className="h-5 w-5 text-gray-400 group-focus-within:text-teal-600 dark:group-focus-within:text-teal-400 transition-colors" />
                        </div>
                        <input
                            type="search"
                            id="device-search"
                            className="block w-full p-5 ltr:pl-14 rtl:pr-14 text-gray-900 border-2 border-gray-200 rounded-2xl bg-white/90 backdrop-blur-sm focus:ring-2 focus:ring-teal-500 focus:border-teal-500 dark:bg-gray-800/90 dark:border-gray-700 dark:placeholder-gray-400 dark:text-white dark:focus:ring-teal-500 dark:focus:border-teal-500 shadow-lg shadow-teal-500/10 transition-all duration-300 focus:shadow-xl focus:shadow-teal-500/20"
                            placeholder={t('searchPlaceholder')}
                            value={searchQuery}
                            onChange={(e) => setSearchQuery(e.target.value)}
                            aria-label={t('searchPlaceholder')}
                        />
                    </div>
                </div>
            </section>

            <section className="mb-12">
                <div className="flex items-center justify-center flex-wrap gap-3">
                    <button 
                        onClick={() => setActiveFilter('all')}
                        className={`relative px-6 py-3 text-base font-semibold rounded-full transition-all duration-300 ${
                            activeFilter === 'all' 
                                ? 'bg-gradient-to-r from-teal-600 to-cyan-600 text-white shadow-lg shadow-teal-500/30 scale-105' 
                                : 'bg-white/90 dark:bg-gray-800/90 text-gray-700 dark:text-gray-300 hover:bg-gray-100 dark:hover:bg-gray-700 shadow-md hover:shadow-lg'
                        }`}
                    >
                        {t('all')}
                        {activeFilter === 'all' && (
                            <span className="absolute -top-1 -right-1 flex h-3 w-3">
                                <span className="animate-ping absolute inline-flex h-full w-full rounded-full bg-teal-400 opacity-75"></span>
                                <span className="relative inline-flex rounded-full h-3 w-3 bg-teal-500"></span>
                            </span>
                        )}
                    </button>
                    {categories.map((category, index) => (
                        <button 
                            key={category.name}
                            onClick={() => setActiveFilter(category.name)}
                            className={`relative px-6 py-3 text-base font-semibold rounded-full transition-all duration-300 ${
                                activeFilter === category.name 
                                    ? 'bg-gradient-to-r from-teal-600 to-cyan-600 text-white shadow-lg shadow-teal-500/30 scale-105' 
                                    : 'bg-white/90 dark:bg-gray-800/90 text-gray-700 dark:text-gray-300 hover:bg-gray-100 dark:hover:bg-gray-700 shadow-md hover:shadow-lg'
                            }`}
                            style={{
                                animationDelay: `${index * 50}ms`,
                            }}
                        >
                            {category.name}
                            {activeFilter === category.name && (
                                <span className="absolute -top-1 -right-1 flex h-3 w-3">
                                    <span className="animate-ping absolute inline-flex h-full w-full rounded-full bg-teal-400 opacity-75"></span>
                                    <span className="relative inline-flex rounded-full h-3 w-3 bg-teal-500"></span>
                                </span>
                            )}
                        </button>
                    ))}
                </div>
            </section>

            <section>
                <DeviceGrid devices={filteredDevices} onDeviceSelect={handleDeviceSelect} />
            </section>
        </div>
    )
  };

  return (
    <div className="bg-gray-50 dark:bg-gray-900 min-h-screen font-sans text-gray-800 dark:text-gray-200">
      <Header />
      <main className="container mx-auto px-4 sm:px-6 lg:px-8 pb-16">
        {renderContent()}
      </main>
    </div>
  );
};

export default App;