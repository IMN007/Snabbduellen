import React, { useState, useEffect, useCallback } from 'react';
import {
    StyleSheet,
    View,
    Text,
    TouchableOpacity,
    StatusBar,
    Alert,
    Dimensions
} from 'react-native';

interface Task {
    text: string;
    answer: 'player1' | 'player2';
    options: string[];
    style?: object;
}

const generateRandomTask = (): Task => {
    const num1 = Math.floor(Math.random() * 10) + 1;
    const num2 = Math.floor(Math.random() * 10) + 1;
    const operators = ['+', '-', '*'];
    const operator = operators[Math.floor(Math.random() * operators.length)];

    let question = '';
    let correctAnswer = 0;

    switch (operator) {
        case '+':
            question = `${num1} + ${num2}`;
            correctAnswer = num1 + num2;
            break;
        case '-':
            question = `${num1} - ${num2}`;
            correctAnswer = num1 - num2;
            break;
        case '*':
            question = `${num1} * ${num2}`;
            correctAnswer = num1 * num2;
            break;
    }

    const correctOption = String(correctAnswer);
    const wrongOption1 = String(correctAnswer + (Math.random() > 0.5 ? 1 : -1) * (Math.floor(Math.random() * 5) + 1));
    const wrongOption2 = String(correctAnswer + (Math.random() > 0.5 ? 1 : -1) * (Math.floor(Math.random() * 5) + 1));

    let options = [correctOption, wrongOption1, wrongOption2];
    options = Array.from(new Set(options)).slice(0, 2);

    for (let i = options.length - 1; i > 0; i--) {
        const j = Math.floor(Math.random() * (i + 1));
        [options[i], options[j]] = [options[j], options[i]];
    }

    const answerPlayer: 'player1' | 'player2' = Math.random() > 0.5 ? 'player1' : 'player2';

    return {
        text: question,
        answer: answerPlayer,
        options: options,
    };
};

const { width, height } = Dimensions.get('window');

const App: React.FC = () => {
    const [playerScores, setPlayerScores] = useState({ player1: 0, player2: 0 });
    const [currentTask, setCurrentTask] = useState<Task | null>(null);
    const [feedback, setFeedback] = useState<string | null>(null);
    const [gameActive, setGameActive] = useState(false);
    const [timeLeft, setTimeLeft] = useState(10);
    const [isPaused, setIsPaused] = useState(false);
    const [roundCount, setRoundCount] = useState(0);

    const maxRounds = 10;

    useEffect(() => {
        let timer: NodeJS.Timeout | undefined;
        if (gameActive && !isPaused && currentTask) {
            console.log('Spel aktivt, inte pausat, och uppgift finns. Startar timer.');
            setTimeLeft(10);
            timer = setInterval(() => {
                setTimeLeft((prevTime) => {
                    if (prevTime <= 1) {
                        clearInterval(timer as NodeJS.Timeout);
                        console.log('Tiden ute. Uppgift missad. Anropar startNewRound.');
                        setFeedback('Tiden är ute!');
                        setTimeout(() => {
                            startNewRound();
                        }, 1000);
                        return 0;
                    }
                    return prevTime - 1;
                });
            }, 1000);
        } else {
            if (timer) clearInterval(timer);
            console.log('Timer stoppad/inte startad: gameActive=' + gameActive + ', isPaused=' + isPaused + ', currentTask=' + !!currentTask);
        }
        return () => {
            if (timer) clearInterval(timer as NodeJS.Timeout);
        };
    }, [gameActive, isPaused, currentTask, startNewRound]);

    useEffect(() => {
        if (gameActive && !currentTask && roundCount === 0) {
            console.log('Game active och ingen uppgift, startar första rundan.');
            startNewRound();
        }
    }, [gameActive, currentTask, roundCount, startNewRound]);


    const startNewRound = useCallback(() => {
        console.log(`Debug: startNewRound anropad. roundCount: ${roundCount}, maxRounds: ${maxRounds}`);
        if (roundCount < maxRounds) {
            setCurrentTask(generateRandomTask());
            setFeedback(null);
            setIsPaused(false);
            setRoundCount(prev => prev + 1);
        } else {
            console.log('Max antal rundor nått. Anropar endGame().');
            endGame();
        }
    }, [roundCount, maxRounds, endGame]);


    const handlePlayerClick = useCallback((player: 'player1' | 'player2') => {
        Alert.alert('Klick Registrerat!', `Spelare ${player} klickade. Game active: ${gameActive}, Paused: ${isPaused}, Current Task: ${!!currentTask}`);
        console.log(`Spelare ${player} klickade.`);

        if (!gameActive) {
            Alert.alert('Klick Ignorerat', 'Spelet är inte aktivt. Tryck på Starta Spel.');
            console.log('Klick ignorerat: Spelet är inte aktivt.');
            return;
        }
        if (isPaused) {
            Alert.alert('Klick Ignorerat', 'Spelet är pausat.');
            console.log('Klick ignorerat: Spelet är pausat.');
            return;
        }
        if (!currentTask) {
            Alert.alert('Klick Ignorerat', 'Ingen uppgift att svara på.');
            console.log('Klick ignorerat: Ingen uppgift att svara på.');
            return;
        }

        if (player === currentTask.answer) {
            Alert.alert('Rätt Svar!', `${player} svarade rätt.`);
            console.log(`${player} svarade rätt!`);
            setPlayerScores((prevScores) => ({
                ...prevScores,
                [player]: prevScores[player] + 1,
            }));
            setFeedback('Rätt!');
            setTimeout(() => startNewRound(), 500);
        } else {
            Alert.alert('Fel Svar!', `${player} svarade fel.`);
            console.log(`${player} svarade fel!`);
            setFeedback('Fel!');
            setTimeout(() => startNewRound(), 500);
        }
    }, [gameActive, isPaused, currentTask, startNewRound, playerScores]);


    const togglePause = useCallback(() => {
        setIsPaused(prev => {
            Alert.alert('Paus Läge', `Pausläge ändrat till: ${!prev}`);
            console.log(`Pausläge ändrat till: ${!prev}`);
            return !prev;
        });
    }, []);

    const startGame = () => {
        Alert.alert('Spel Startat!', 'Spelet har börjat.');
        console.log('Startar spel...');
        setPlayerScores({ player1: 0, player2: 0 });
        setRoundCount(0);
        setGameActive(true);
        setIsPaused(false);
        setCurrentTask(null);
        setTimeLeft(10);
    };

    const endGame = () => {
        Alert.alert('Spelet Avslutat!', 'Spelet har avslutats.');
        console.log('Avslutar spel.');
        setGameActive(false);
        setIsPaused(false);
        setCurrentTask(null);
        Alert.alert(
            'Spelet Slut!',
            `Spelare 1: ${playerScores.player1} poäng\nSpelare 2: ${playerScores.player2} poäng`,
            [{ text: 'Spela igen', onPress: startGame }]
        );
    };

    return (
        <View style={styles.gameContainer}>
            <StatusBar hidden />

            {gameActive && (
                <TouchableOpacity
                    onPress={togglePause}
                    style={styles.pauseButton}
                >
                    <Text style={styles.pauseButtonText}>||</Text>
                </TouchableOpacity>
            )}

            <TouchableOpacity
                style={styles.player1Area}
                onPress={() => handlePlayerClick('player1')}
                activeOpacity={0.7}
            >
                <Text style={[styles.scoreText, styles.player1Score]}>P1: {playerScores.player1}</Text>
            </TouchableOpacity>

            {gameActive && !isPaused && (
                <View style={styles.taskOverlay}>
                    <View style={styles.taskContainer}>
                        {currentTask && (
                            <>
                                <Text style={[styles.taskText, currentTask.style]}>
                                    {currentTask.text}
                                </Text>
                                <View style={styles.optionsContainer}>
                                    {currentTask.options.map((option, index) => (
                                        <View key={index} style={styles.optionBubble}>
                                            <Text style={styles.optionText}>{option}</Text>
                                        </View>
                                    ))}
                                </View>
                            </>
                        )}
                        {feedback && (
                            <Text style={styles.feedbackText}>{feedback}</Text>
                        )}
                        <Text style={styles.timerText}>{timeLeft}s</Text>
                    </View>
                </View>
            )}

            <TouchableOpacity
                style={styles.player2Area}
                onPress={() => handlePlayerClick('player2')}
                activeOpacity={0.7}
            >
                <Text style={[styles.scoreText, styles.player2Score]}>P2: {playerScores.player2}</Text>
            </TouchableOpacity>

            {!gameActive && (
                <View style={styles.startButtonContainer}>
                    <TouchableOpacity
                        style={styles.startButton}
                        onPress={startGame}
                    >
                        <Text style={styles.startButtonText}>Starta Spel</Text>
                    </TouchableOpacity>
                </View>
            )}

            {isPaused && gameActive && (
                <View style={styles.pauseOverlay}>
                    <Text style={styles.pauseText}>Pausat</Text>
                    <TouchableOpacity
                        style={styles.resumeButton}
                        onPress={togglePause}
                    >
                        <Text style={styles.resumeButtonText}>Fortsätt</Text>
                    </TouchableOpacity>
                    <TouchableOpacity
                        style={styles.endGameButton}
                        onPress={endGame}
                    >
                        <Text style={styles.endGameButtonText}>Avsluta Spel</Text>
                    </TouchableOpacity>
                </View>
            )}
        </View>
    );
};

const styles = StyleSheet.create({
    gameContainer: {
        flex: 1,
        backgroundColor: '#f0f0f0',
    },
    player1Area: {
        flex: 1,
        backgroundColor: '#ffaaaa',
        justifyContent: 'flex-start',
        alignItems: 'center',
        paddingTop: 50,
    },
    player2Area: {
        flex: 1,
        backgroundColor: '#aaffaa',
        justifyContent: 'flex-end',
        alignItems: 'center',
        paddingBottom: 50,
    },
    scoreText: {
        fontSize: 48,
        fontWeight: 'bold',
        color: '#333',
    },
    player1Score: {
        color: '#d00',
    },
    player2Score: {
        color: '#0d0',
    },
    taskOverlay: {
        position: 'absolute',
        top: 0,
        left: 0,
        right: 0,
        bottom: 0,
        justifyContent: 'center',
        alignItems: 'center',
        backgroundColor: 'rgba(0,0,0,0.5)',
        zIndex: 10,
    },
    taskContainer: {
        backgroundColor: '#fff',
        padding: 20,
        borderRadius: 15,
        alignItems: 'center',
        elevation: 5,
        shadowColor: '#000',
        shadowOffset: { width: 0, height: 2 },
        shadowOpacity: 0.25,
        shadowRadius: 3.84,
        width: '80%',
    },
    taskText: {
        fontSize: 32,
        fontWeight: 'bold',
        marginBottom: 10,
        textAlign: 'center',
        color: '#333',
    },
    optionsContainer: {
        flexDirection: 'row',
        justifyContent: 'space-around',
        width: '100%',
        marginTop: 10,
    },
    optionBubble: {
        backgroundColor: '#eee',
        paddingVertical: 10,
        paddingHorizontal: 15,
        borderRadius: 20,
        minWidth: 80,
        alignItems: 'center',
        marginHorizontal: 5,
    },
    optionText: {
        fontSize: 20,
        color: '#555',
        fontWeight: 'bold',
    },
    feedbackText: {
        fontSize: 24,
        fontWeight: 'bold',
        marginTop: 15,
        color: 'blue',
    },
    timerText: {
        fontSize: 40,
        fontWeight: 'bold',
        color: 'navy',
        marginTop: 20,
    },
    startButtonContainer: {
        position: 'absolute',
        top: 0,
        left: 0,
        right: 0,
        bottom: 0,
        justifyContent: 'center',
        alignItems: 'center',
    },
    startButton: {
        backgroundColor: '#4CAF50',
        paddingVertical: 15,
        paddingHorizontal: 30,
        borderRadius: 10,
        elevation: 3,
        shadowColor: '#000',
        shadowOffset: { width: 0, height: 2 },
        shadowOpacity: 0.25,
        shadowRadius: 3.84,
    },
    startButtonText: {
        color: 'white',
        fontSize: 24,
        fontWeight: 'bold',
    },
    pauseButton: {
        position: 'absolute',
        top: StatusBar.currentHeight ? StatusBar.currentHeight + 10 : 10,
        right: 10,
        backgroundColor: 'rgba(0,0,0,0.4)',
        padding: 8,
        borderRadius: 20,
        zIndex: 10,
    },
    pauseButtonText: {
        color: 'white',
        fontSize: 20,
        fontWeight: 'bold',
    },
    pauseOverlay: {
        position: 'absolute',
        top: 0,
        left: 0,
        right: 0,
        bottom: 0,
        backgroundColor: 'rgba(0,0,0,0.7)',
        justifyContent: 'center',
        alignItems: 'center',
        zIndex: 9,
    },
    pauseText: {
        color: 'white',
        fontSize: 48,
        fontWeight: 'bold',
        marginBottom: 30,
    },
    resumeButton: {
        backgroundColor: '#007bff',
        paddingVertical: 15,
        paddingHorizontal: 30,
        borderRadius: 10,
        marginBottom: 15,
    },
    resumeButtonText: {
        color: 'white',
        fontSize: 22,
        fontWeight: 'bold',
    },
    endGameButton: {
        backgroundColor: '#dc3545',
        paddingVertical: 10,
        paddingHorizontal: 20,
        borderRadius: 8,
    },
    endGameButtonText: {
        color: 'white',
        fontSize: 18,
        fontWeight: 'bold',
    },
});

export default App;